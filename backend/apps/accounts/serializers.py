from dj_rest_auth.registration.serializers import RegisterSerializer as BaseRegisterSerializer
from dj_rest_auth.registration.serializers import SocialLoginSerializer
from rest_framework import serializers

from apps.accounts.models import User


class RegisterSerializer(BaseRegisterSerializer):
    full_name = serializers.CharField(max_length=255)

    def get_cleaned_data(self):
        data = super().get_cleaned_data()
        data["full_name"] = self.validated_data.get("full_name", "")
        return data

    def save(self, request):
        user = super().save(request)
        user.full_name = self.cleaned_data["full_name"]
        user.save(update_fields=["full_name"])
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "email", "full_name", "role", "civic_karma", "created_at")


class AuthProviderSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()
    kind = serializers.ChoiceField(choices=("social", "classic"))
    enabled = serializers.BooleanField()
    configuration_hint = serializers.CharField(required=False, allow_blank=True)
    client_id = serializers.CharField(required=False, allow_blank=True)
    ios_client_id = serializers.CharField(required=False, allow_blank=True)
    android_client_id = serializers.CharField(required=False, allow_blank=True)
    web_client_id = serializers.CharField(required=False, allow_blank=True)
    authorize_url = serializers.CharField(required=False, allow_blank=True)
    scopes = serializers.ListField(child=serializers.CharField(), required=False)
    response_type = serializers.CharField(required=False, allow_blank=True)
    exchange_path = serializers.CharField(required=False, allow_blank=True)
    use_pkce = serializers.BooleanField(required=False)


class ProviderSocialLoginSerializer(SocialLoginSerializer):
    callback_url = serializers.CharField(required=False, allow_blank=True)

    def set_callback_url(self, view, adapter_class):
        callback_url = self.initial_data.get("callback_url")
        if callback_url:
            self.callback_url = callback_url
            return
        super().set_callback_url(view, adapter_class)
