"""
Schémas de requête (Pydantic v2) pour l’authentification.

Dépendances : pip install "pydantic[email]>=2"   (EmailStr nécessite email-validator)
"""
from pydantic import BaseModel, EmailStr, Field, model_validator


class SignupIn(BaseModel):
    """Inscription : les contraintes sont celles du cahier des charges."""

    matricule: str = Field(min_length=1, max_length=50)
    code: str = Field(min_length=1, max_length=255)
    username: str = Field(min_length=3, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str = Field(min_length=8, max_length=128)

    @model_validator(mode="after")
    def passwords_match(self) -> "SignupIn":
        if self.password != self.confirm_password:
            raise ValueError("Les mots de passe ne correspondent pas.")
        return self


class LoginIn(BaseModel):
    """Connexion avec le nom d’utilisateur OU le courriel, et le mot de passe."""

    identifier: str = Field(min_length=3, max_length=255, description="Nom d’utilisateur ou courriel")
    password: str = Field(min_length=1, max_length=128)
