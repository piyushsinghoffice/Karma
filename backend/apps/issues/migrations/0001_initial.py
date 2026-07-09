import django.contrib.gis.db.models.fields
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Issue",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=160)),
                ("description", models.TextField()),
                ("category", models.CharField(choices=[("pothole", "Pothole"), ("road_damage", "Road Damage"), ("garbage", "Garbage"), ("broken_streetlight", "Broken Streetlight"), ("water_leakage", "Water Leakage"), ("drainage", "Drainage"), ("broken_footpath", "Broken Footpath"), ("illegal_dumping", "Illegal Dumping"), ("other", "Other")], max_length=32)),
                ("severity", models.CharField(choices=[("low", "Low"), ("medium", "Medium"), ("high", "High"), ("critical", "Critical")], default="medium", max_length=16)),
                ("status", models.CharField(choices=[("open", "Open"), ("verified", "Verified"), ("acknowledged", "Acknowledged"), ("in_progress", "In Progress"), ("resolved", "Resolved"), ("reopened", "Reopened"), ("closed", "Closed"), ("rejected", "Rejected")], default="open", max_length=32)),
                ("location", django.contrib.gis.db.models.fields.PointField(geography=True, srid=4326)),
                ("latitude", models.DecimalField(decimal_places=6, max_digits=9)),
                ("longitude", models.DecimalField(decimal_places=6, max_digits=9)),
                ("address", models.CharField(blank=True, max_length=255)),
                ("community_confidence", models.DecimalField(decimal_places=2, default=0, max_digits=5)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("duplicate_of", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.PROTECT, related_name="duplicates", to="issues.issue")),
                ("reporter", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="reported_issues", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ("-created_at",)},
        ),
        migrations.AddIndex(model_name="issue", index=models.Index(fields=["category", "status"], name="issues_issue_categor_081cf9_idx")),
        migrations.AddIndex(model_name="issue", index=models.Index(fields=["created_at"], name="issues_issue_created_0a01b1_idx")),
        migrations.CreateModel(
            name="IssueImage",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("image", models.ImageField(upload_to="issues/before/")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("issue", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="images", to="issues.issue")),
            ],
        ),
        migrations.CreateModel(
            name="IssueEvent",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("event_type", models.CharField(choices=[("issue_created", "Issue Created"), ("issue_status_changed", "Issue Status Changed"), ("issue_image_added", "Issue Image Added")], max_length=64)),
                ("from_status", models.CharField(blank=True, choices=[("open", "Open"), ("verified", "Verified"), ("acknowledged", "Acknowledged"), ("in_progress", "In Progress"), ("resolved", "Resolved"), ("reopened", "Reopened"), ("closed", "Closed"), ("rejected", "Rejected")], max_length=32)),
                ("to_status", models.CharField(blank=True, choices=[("open", "Open"), ("verified", "Verified"), ("acknowledged", "Acknowledged"), ("in_progress", "In Progress"), ("resolved", "Resolved"), ("reopened", "Reopened"), ("closed", "Closed"), ("rejected", "Rejected")], max_length=32)),
                ("payload", models.JSONField(blank=True, default=dict)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("actor", models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name="issue_events", to=settings.AUTH_USER_MODEL)),
                ("issue", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="events", to="issues.issue")),
            ],
            options={"ordering": ("created_at",)},
        ),
    ]
