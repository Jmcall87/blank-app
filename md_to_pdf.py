import unicodedata
from fpdf import FPDF
import re

def sanitize(t):
    if not isinstance(t, str):
        t = str(t)
    t = t.replace('—', '--').replace('–', '-').replace('’', "'").replace('“', '"').replace('”', '"').replace('‘', "'").replace('…', '...')
    return t.encode('ascii', 'ignore').decode('ascii')

class PDF(FPDF):
    def header(self):
        self.set_font('Helvetica', 'I', 8)
        self.set_text_color(100, 100, 100)
        self.cell(0, 5, sanitize('Freelance Chat & Text Work -- 50 Rules | Created 2026-08-22'), align='C')
        self.ln(2)
        self.set_draw_color(0, 102, 204)
        self.set_line_width(0.3)
        self.line(10, self.get_y(), 200, self.get_y())
        self.ln(3)

    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 8)
        self.set_text_color(150, 150, 150)
        self.cell(0, 10, f'Page {self.page_no()}/{{nb}}', align='C')

pdf = PDF()
pdf.alias_nb_pages()
pdf.set_auto_page_break(auto=True, margin=15)
pdf.add_page()

# Title
pdf.set_font('Helvetica', 'B', 18)
pdf.set_text_color(0, 51, 102)
pdf.cell(0, 10, 'Freelance Chat & Text Work', ln=True, align='C')
pdf.set_font('Helvetica', '', 11)
pdf.set_text_color(60, 60, 60)
pdf.cell(0, 6, sanitize('50 Rules -- Adult-Context Text-Only (1-25) vs. Regular Chat (26-50)'), ln=True, align='C')
pdf.cell(0, 6, 'Adult = text only, no calling | Regular = calling OK, computer-free options included', ln=True, align='C')
pdf.ln(3)
pdf.set_draw_color(0, 102, 204)
pdf.set_line_width(0.5)
pdf.line(30, pdf.get_y(), 180, pdf.get_y())
pdf.ln(6)

# Note box
pdf.set_fill_color(240, 248, 255)
pdf.set_font('Helvetica', '', 7.5)
pdf.multi_cell(0, 4.5,
    sanitize('NOTE: These are job/safety guidelines, not content instructions. Adult-context rules cover age verification, anonymity, pay verification, boundaries, and tax -- they never describe conversation content. Check agency reviews before starting; verify pay terms; never pay to apply.'))
pdf.ln(2)

with open('chat_work_50_rules.md', 'r', encoding='utf-8') as f:
    lines = f.read().splitlines()

i = 0
while i < len(lines):
    line = sanitize(lines[i])
    # Skip empty lines and markdown dividers
    if line.strip() == '' or line.strip() == '---':
        i += 1
        continue
    # Major section headers inside === ... ===
    m = re.match(r'=== (.+?) ===', line)
    if m:
        title = sanitize(m.group(1).strip())
        pdf.set_font('Helvetica', 'B', 13)
        pdf.set_text_color(0, 51, 102)
        pdf.set_fill_color(230, 240, 250)
        pdf.cell(0, 9, f'  {title}', ln=True, fill=True)
        pdf.set_draw_color(0, 102, 204)
        pdf.set_line_width(0.4)
        pdf.line(10, pdf.get_y(), 200, pdf.get_y())
        pdf.ln(3)
        i += 1
        continue
    # Sub-headers (bold lines with dashes or just bold)
    if line.startswith('## '):
        pdf.set_font('Helvetica', 'B', 11)
        pdf.set_text_color(0, 80, 130)
        pdf.cell(0, 7, line.replace('## ', '').strip(), ln=True)
        pdf.ln(1)
        i += 1
        continue
    # Cross-cutting note subsection
    if line.startswith('### '):
        pdf.set_font('Helvetica', 'B', 10)
        pdf.set_text_color(40, 40, 40)
        pdf.cell(0, 6, line.replace('### ', '').strip(), ln=True)
        pdf.ln(1)
        i += 1
        continue
    # Numbered rules (1. 2. etc.)
    rule_match = re.match(r'(\d+)\.\s+(.*)', line)
    if rule_match:
        num = rule_match.group(1)
        text = sanitize(rule_match.group(2).strip())
        pdf.set_font('Helvetica', 'B', 9)
        pdf.set_text_color(0, 102, 204)
        pdf.cell(10, 5, f'{num}.')
        pdf.set_font('Helvetica', '', 8.5)
        pdf.set_text_color(40, 40, 40)
        # Multi-cell for wrapping
        pdf.multi_cell(0, 4.5, text)
        pdf.ln(1)
        i += 1
        continue
    # Other lines (like bold descriptions inside rules that span multiple lines)
    # If a non-rule line starts with text and continues, treat as continuation
    if line.startswith('**') and not line.startswith('**NOTE'):
        # Bold inline text inside rules is handled by the rule parser above; 
        # for standalone bold lines, treat as sub-note
        pdf.set_font('Helvetica', 'B', 8.5)
        pdf.set_text_color(60, 60, 60)
        pdf.cell(0, 5, line.replace('**', '').strip(), ln=True)
        pdf.ln(0.5)
        i += 1
        continue
    # General text / intro paragraph / bullet notes not numbered
    if line.strip() and not line.startswith('-'):
        # Treat as regular paragraph
        pdf.set_font('Helvetica', '', 8)
        pdf.set_text_color(50, 50, 50)
        pdf.multi_cell(0, 3.5, line)
        pdf.ln(1)
        i += 1
        continue
    # Bullet points with dash
    if line.strip().startswith('- '):
        pdf.set_font('Helvetica', '', 8)
        pdf.set_text_color(50, 50, 50)
        pdf.cell(4, 4, chr(149))  # bullet
        pdf.multi_cell(0, 3.5, line[2:].strip())
        pdf.ln(0.5)
        i += 1
        continue
    i += 1

pdf.output('chat_work_50_rules.pdf')
print('PDF created: chat_work_50_rules.pdf')
