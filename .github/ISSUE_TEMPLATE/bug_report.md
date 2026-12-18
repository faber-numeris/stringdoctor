name: Bug Report
description: Report an unexpected behavior or crash in StringDoctor.
body:
  - type: textarea
    id: description
    attributes:
      label: What happened?
    validations:
      required: true
  - type: textarea
    id: repro
    attributes:
      label: Input text, selections, and command used
    validations:
      required: true
  - type: input
    id: version
    attributes:
      label: Extension & VS Code version (Desktop or Web)
