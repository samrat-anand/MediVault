from pydantic import BaseModel


class RootResponse(BaseModel):
    name: str
    version: str
    environment: str
    status: str
    docs_url: str


class HealthResponse(BaseModel):
    status: str
    service: str
    environment: str
    timestamp: str


class DatabaseStatus(BaseModel):
    configured: bool


class ApiHealthResponse(BaseModel):
    status: str
    service: str
    api_version: str
    environment: str
    timestamp: str
    database: DatabaseStatus
