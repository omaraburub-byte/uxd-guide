"""Site configuration. To make a guide for another course, copy this folder,
change SITE and PARTS, and write new topic files in content/<lang>/."""

SITE = {
    "brand": "UXD<em>.</em>guide",
    "brand_text": "UXD.guide",
    "tagline": "user experience design, simply",
    "title": "User Experience Design: a study guide",
    "site_url": "https://omaraburub-byte.github.io/uxd-guide/",
    "og_alt": "UXD.guide: User experience design, simply. A free study guide for the User Experience Design course.",
    "blurb": ("A free study guide to user experience design with one page per topic: UX and UI, design thinking, usability, user research, personas, journey maps, wireframes, prototypes, colour and visual design, with worked examples, hands-on labs and a glossary."),
    "glossary_desc": "Every user experience design term explained in plain words.",
    "book_file": None,                      # set to a PDF name to publish a book (see book.py in the metrics guide)
    "sheet_file": None,                     # set to a PDF name to publish a cheat sheet
    "author": "UXD.guide",
    "course": "User Experience Design (UXD)",
    "instructor": "",
    "university": "",
    "year": "2026",
}

# Languages: add "ar" here (and content/ar/, data/ar/) to publish an Arabic edition under /ar/.
LANGS = {
    "en": {"dir": "ltr", "prefix": "", "name": "English"},
}

STRINGS = {
    "en": {
        "search": "Search topics and terms…",
        "searchLabel": "Search the guide",
        "theme": "Switch light or dark",
        "menu": "Open topics",
        "home": "Home", "glossary": "Glossary", "formulas": "Cheat sheet", "practice": "Practice",
        "flashcards": "Flashcards", "book": "Book (PDF)", "sheet": "Cheat sheet (PDF)", "about": "About",
        "part": "Part", "prev": "Previous", "next": "Next",
        "quick": "Quick revision", "full": "Full guide", "depth": "Reading depth",
        "read": "min read", "difficulty": "difficulty", "onPage": "On this page",
        "credit": "Based on the lecture slides and exercises of the course <b>{course}</b>.",
        "free": "A free guide to user experience design",
        "more": "More", "right": "Correct.", "wrong": "Not quite.",
        "noHits": "No match for “%s”.",
        "k_topic": "TOPIC", "k_section": "SECTION", "k_term": "TERM", "k_page": "PAGE",
        "showAll": "Show all answers", "hideAll": "Hide all answers",
    },
}

PARTS = [
    ("1", "Foundations", "What UX and UI are, the processes that guide design, and what makes a product usable.", "UX", [
        ("ux-basics", "What UX and UI are"),
        ("ucd-design-thinking", "UCD and design thinking"),
        ("usability", "Usability"),
    ]),
    ("2", "User research", "Learn who the users are and what they need before designing anything.", "R", [
        ("research-basics", "User research basics"),
        ("research-methods", "Research methods"),
        ("competitor-user-analysis", "Competitor and user analysis"),
    ]),
    ("3", "Presenting the findings", "Turn research into personas, stories and journeys the whole team can use.", "P", [
        ("personas-affinity", "Personas and affinity diagrams"),
        ("user-stories-journeys", "User stories and journey maps"),
    ]),
    ("4", "Structure and flow", "Organise content and tell the story of how people will use it.", "IA", [
        ("information-architecture", "Information architecture"),
        ("storyboarding", "Storyboarding"),
    ]),
    ("5", "Wireframes and prototypes", "Sketch the layout, then build something users can try.", "WF", [
        ("wireframing", "Wireframing"),
        ("prototyping", "Prototypes and UI components"),
    ]),
    ("6", "Visual design", "Colour and layout principles that guide the eye and keep text readable.", "Aa", [
        ("colour-theory", "Colour theory"),
        ("visual-design-principles", "Visual design principles"),
    ]),
    ("7", "Worked exercises", "The practical tasks with model answers: empathy maps, personas, storyboard and wireframes.", "✎", [
        ("exercise-empathy-persona", "Empathy maps and personas"),
        ("exercise-storyboard-wireframe", "Storyboard and wireframes"),
    ]),
]

PAGES = [  # shared pages: (slug, title key)
    ("index", "home"), ("glossary", "glossary"), ("formulas", "formulas"),
    ("practice", "practice"), ("flashcards", "flashcards"), ("about", "about"),
]
