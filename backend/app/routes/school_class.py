
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.school_class import (
    SchoolClassCreate,
    SchoolClassResponse
)
from app.crud.school_class import (
    create_class,
    get_classes,
    get_class_by_id
)

router = APIRouter(
    prefix="/classes",
    tags=["Classes"]
)


@router.post(
    "/",
    response_model=SchoolClassResponse,
    status_code=status.HTTP_201_CREATED
)
def add_class(
    data: SchoolClassCreate,
    db: Session = Depends(get_db)
):
    result = create_class(db, data.class_name)

    if result == "CLASS_ALREADY_EXISTS":
        raise HTTPException(
            status_code=409,
            detail="Class already exists"
        )

    return result


@router.get("/", response_model=list[SchoolClassResponse])
def list_classes(db: Session = Depends(get_db)):
    return get_classes(db)


@router.get("/{class_id}", response_model=SchoolClassResponse)
def retrieve_class(
    class_id: int,
    db: Session = Depends(get_db)
):
    school_class = get_class_by_id(db, class_id)

    if school_class is None:
        raise HTTPException(
            status_code=404,
            detail="Class not found"
        )

    return school_class
