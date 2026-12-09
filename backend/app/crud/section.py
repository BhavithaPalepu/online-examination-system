
from sqlalchemy.orm import Session

from app.models.section import Section
from app.models.school_class import SchoolClass


def create_section(db: Session, section_name: str, class_id: int):

    school_class = db.query(SchoolClass).filter(
        SchoolClass.class_id == class_id
    ).first()

    if school_class is None:
        return "CLASS_NOT_FOUND"

    existing_section = db.query(Section).filter(
        Section.section_name == section_name,
        Section.class_id == class_id
    ).first()

    if existing_section:
        return "SECTION_ALREADY_EXISTS"

    section = Section(
        section_name=section_name,
        class_id=class_id
    )

    db.add(section)
    db.commit()
    db.refresh(section)

    return section


def get_sections(db: Session, class_id: int = None):

    query = db.query(Section)

    if class_id is not None:
        query = query.filter(Section.class_id == class_id)

    return query.all()


def get_section_by_id(db: Session, section_id: int):

    return db.query(Section).filter(
        Section.section_id == section_id
    ).first()
