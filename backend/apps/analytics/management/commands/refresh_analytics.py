from django.core.management.base import BaseCommand

from apps.analytics.services import refresh_analytics


class Command(BaseCommand):
    help = "Refresh global, constituency, and representative analytics tables."

    def handle(self, *args, **options):
        refresh_analytics()
        self.stdout.write(self.style.SUCCESS("Analytics refreshed."))
