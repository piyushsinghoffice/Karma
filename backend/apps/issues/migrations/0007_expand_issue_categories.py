from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("issues", "0006_alter_issueevent_event_type_issueresolution_and_more"),
    ]

    operations = [
        migrations.AlterField(
            model_name="issue",
            name="category",
            field=models.CharField(
                choices=[
                    ("pothole", "Pothole"),
                    ("road_damage", "Road Damage"),
                    ("garbage", "Garbage"),
                    ("broken_streetlight", "Broken Streetlight"),
                    ("water_leakage", "Water Leakage"),
                    ("drainage", "Drainage"),
                    ("broken_footpath", "Broken Footpath"),
                    ("illegal_dumping", "Illegal Dumping"),
                    ("open_manhole", "Open Manhole"),
                    ("traffic_signal", "Traffic Signal"),
                    ("public_toilet", "Public Toilet"),
                    ("park_damage", "Park Damage"),
                    ("encroachment", "Encroachment"),
                    ("stray_animals", "Stray Animals"),
                    ("other", "Other"),
                ],
                max_length=32,
            ),
        ),
    ]
