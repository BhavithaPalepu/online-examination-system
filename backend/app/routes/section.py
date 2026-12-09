
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.section import SectionCreate, SectionResponse
from app.crud.section import (
    create_section,
    get_sections,
    get_section_by_id
)

router = APIRouter(
    prefix="/sections",
    tags=["Sections"]
)


@router.post(
    "/",
    response_model=SectionResponse,
    status_code=status.HTTP_201_CREATED
)
def add_section(
    data: SectionCreate,
    db: Session = Depends(get_db)
):
    result = create_section(
        db,
        data.section_name,
        data.class_id
    )

    if result == "CLASS_NOT_FOUND":
        raise HTTPException(
            status_code=404,
            detail="Class not found"
        )

    if result == "SECTION_ALREADY_EXISTS":
        raise HTTPException(
            status_code=409,
            detail="Section already exists in this class"
        )

    return result


@router.get("/", response_model=list[SectionResponse])
def list_sections(
    class_id: int = None,
    db: Session = Depends(get_db)
):
    return get_sections(db, class_id)


@router.get("/{section_id}", response_model=SectionResponse)
def retrieve_section(
    section_id: int,
    db: Session = Depends(get_db)
):
    section = get_section_by_id(db, section_id)

    if section is None:
        raise HTTPException(
            status_code=404,
            detail="Section not found"
        )

    return section
