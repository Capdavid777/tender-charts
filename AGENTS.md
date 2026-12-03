# Project architecture

- Apply shared data-table presentation in global CSS, excluding calendar grids, so stored HTML reports, rich-text editing and dashboard tables use consistent borders and headings.
- Table header descendants inherit their header surface foreground; sortable headers use the shared tableHeader Button variant without duplicate cell padding, so light-mode controls retain contrast and align with static headings.