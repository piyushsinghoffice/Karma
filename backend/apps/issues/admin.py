from django.contrib import admin

from apps.issues.models import Issue, IssueEvent, IssueImage

admin.site.register(Issue)
admin.site.register(IssueImage)
admin.site.register(IssueEvent)
