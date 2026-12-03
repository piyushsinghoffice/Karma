from __future__ import annotations

import logging
import os
from io import BytesIO

import dramatiq
from django.apps import apps as django_apps
from django.core.files.base import ContentFile
from PIL import Image as PILImage
from PIL import ImageOps

logger = logging.getLogger(__name__)


def _strip_image_privacy_metadata(*, app_label: str, model_name: str, pk: int) -> None:
    model = django_apps.get_model(app_label, model_name)
    instance = model.objects.filter(pk=pk).first()
    if not instance or not instance.image:
        return

    try:
        with instance.image.open("rb") as source:
            picture = PILImage.open(source)
            picture = ImageOps.exif_transpose(picture)
            picture.load()
            save_format = picture.format or "JPEG"
            if save_format == "JPEG" and picture.mode in ("RGBA", "P"):
                picture = picture.convert("RGB")
            buffer = BytesIO()
            picture.save(buffer, format=save_format)
    except Exception:
        logger.exception("Failed to strip privacy metadata for %s.%s#%s", app_label, model_name, pk)
        return

    name = instance.image.name
    storage = instance.image.storage
    storage.delete(name)
    storage.save(name, ContentFile(buffer.getvalue()))


@dramatiq.actor
def strip_image_privacy_metadata_actor(*, app_label: str, model_name: str, pk: int) -> None:
    _strip_image_privacy_metadata(app_label=app_label, model_name=model_name, pk=pk)


def enqueue_image_privacy_scrub(instance) -> None:
    kwargs = {
        "app_label": instance._meta.app_label,
        "model_name": instance._meta.model_name,
        "pk": instance.pk,
    }
    if os.getenv("KARMA_TASKS_INLINE", "true").lower() == "true":
        _strip_image_privacy_metadata(**kwargs)
        return
    strip_image_privacy_metadata_actor.send(**kwargs)
