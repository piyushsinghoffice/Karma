from __future__ import annotations

from rest_framework import serializers

ALLOWED_IMAGE_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
MAX_IMAGE_FILE_SIZE = 10 * 1024 * 1024


def validate_uploaded_images(images):
    for image in images:
        content_type = getattr(image, "content_type", "")
        if content_type and content_type not in ALLOWED_IMAGE_CONTENT_TYPES:
            raise serializers.ValidationError(
                f"Unsupported image type '{content_type}'. Allowed types: JPEG, PNG, WEBP."
            )

        if getattr(image, "size", 0) > MAX_IMAGE_FILE_SIZE:
            raise serializers.ValidationError("Each image must be 10 MB or smaller.")

    return images
