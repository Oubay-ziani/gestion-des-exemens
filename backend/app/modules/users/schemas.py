from pydantic import BaseModel, Field, field_validator


class AssignRoleRequest(BaseModel):
    role_name: str = Field(
        min_length=1,
        max_length=50
    )

    @field_validator("role_name")
    @classmethod
    def validate_role_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Role name cannot be empty")

        return value


class UserRolesResponse(BaseModel):
    user_id: int
    roles: list[str]