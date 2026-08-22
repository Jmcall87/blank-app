from fpdf import FPDF

class Doc(FPDF):
    def header(self):
        if self.page_no() == 1:
            return
        self.set_font('Helvetica', 'I', 7)
        self.set_text_color(120, 120, 120)
        self.cell(0, 4, 'Freelance Chat & Text Work -- Master Guide | 2026-08-22', align='C')
        self.ln(1)
        self.set_draw_color(0, 102, 204)
        self.set_line_width(0.2)
        self.line(10, self.get_y(), 200, self.get_y())
        self.ln(3)

    def footer(self):
        self.set_y(-15)
        self.set_font('Helvetica', 'I', 7)
        self.set_text_color(140, 140, 140)
        self.cell(0, 10, f'Page {self.page_no()}/{{nb}}', align='C')

pdf = Doc()
pdf.alias_nb_pages()
pdf.set_auto_page_break(auto=True, margin=12)

# ============== COVER ==============
pdf.add_page()
pdf.set_fill_color(0, 51, 102)
pdf.rect(0, 0, 210, 60, style='F')
pdf.set_y(18)
pdf.set_font('Helvetica', 'B', 26)
pdf.set_text_color(255, 255, 255)
pdf.cell(0, 10, 'Freelance Chat & Text Work', ln=True, align='C')
pdf.set_font('Helvetica', '', 13)
pdf.set_text_color(220, 220, 230)
pdf.cell(0, 8, 'A Complete Guide -- Rules, Agencies, and Safety', ln=True, align='C')
pdf.set_draw_color(255, 255, 255)
pdf.set_line_width(0.5)
pdf.line(50, pdf.get_y()+2, 160, pdf.get_y()+2)
pdf.set_y(75)
pdf.set_font('Helvetica', '', 10)
pdf.set_text_color(60, 60, 60)
pdf.cell(0, 6, '50 Rules | Adult-Context Text-Only (1-25)  |  Regular Chat (26-50)', ln=True, align='C')
pdf.cell(0, 6, 'Includes: Agency links | Calling rules | Computer-free options | Warnings', ln=True, align='C')
pdf.ln(4)

# Note block
pdf.set_fill_color(250, 245, 240)
pdf.set_draw_color(200, 160, 60)
pdf.set_line_width(0.4)
pdf.set_font('Helvetica', '', 8)
pdf.multi_cell(0, 4,
    'This document combines the 50-rule framework (adult text-only vs regular chat), the direct agency links (Texting Factory, Chat Recruit, LiveLines UK, Cloudworkers, TexKings, TaskUs, Arise, FlirtBucks, Text 121), and critical safety notes. It is a standalone guide, not the Streamlit app.')

pdf.set_y(130)
pdf.set_font('Helvetica', 'B', 10)
pdf.set_text_color(0, 102, 204)
pdf.cell(0, 6, 'Created: 2026-08-22  |  For remote freelance chat/text and moderation work', ln=True, align='C')
pdf.ln(2)
pdf.set_font('Helvetica', 'I', 9)
pdf.set_text_color(100, 100, 120)
pdf.cell(0, 6, 'Adult-context = text-only, no calling  |  Regular = calling OK, computer-free allowed', ln=True, align='C')

# ============== SECTION 1: 50 RULES ==============
pdf.add_page()
pdf.set_font('Helvetica', 'B', 14)
pdf.set_text_color(0, 51, 102)
pdf.cell(0, 8, 'SECTION 1: 50 RULES', ln=True)
pdf.set_draw_color(0, 102, 204)
pdf.set_line_width(0.5)
pdf.line(10, pdf.get_y(), 200, pdf.get_y())
pdf.ln(2)

# Read rules from file and insert compactly
with open('chat_work_50_rules.md', 'r', encoding='utf-8') as f:
    content = f.read()

# Extract rules 1-50 using regex
import re
rules = re.findall(r'\b(\d{1,2})\.\s+(.*?)(?=\n\d+\.|\n---|\Z)', content, re.DOTALL)
# Actually simpler: split by numbered lines
lines = content.splitlines()
rules_list = []
current_num = None
current_text = []
for line in lines:
    m = re.match(r'(\d{1,2})\.\s+(.*)', line)
    if m:
        if current_num is not None:
            rules_list.append((current_num, ' '.join(current_text)))
        current_num = m.group(1)
        current_text = [m.group(2)]
    elif current_num is not None and (line.startswith('  ') or line.startswith('-') or line.strip() == ''):
        # continuation / bullet / blank
        if line.strip() != '':
            current_text.append(line.strip())
    elif current_num is not None and line.startswith('**'):
        current_text.append(line.replace('**',''))
    else:
        # next section or end
        if current_num is not None:
            rules_list.append((current_num, ' '.join(current_text)))
            current_num = None
            current_text = []
if current_num is not None:
    rules_list.append((current_num, ' '.join(current_text)))

# Only take first 50 if more
rules_list = rules_list[:50]

pdf.set_font('Helvetica', '', 7)
pdf.set_text_color(30, 30, 30)
for num, text in rules_list:
    # Clean text for ascii
    text = text.replace('—','--').replace('’',"'").replace('“','"').replace('”','"').encode('ascii','ignore').decode('ascii')
    # Compact format: number in bold, text wrapped
    pdf.set_font('Helvetica', 'B', 7)
    pdf.set_text_color(0, 102, 204)
    pdf.cell(8, 3.5, f'{num}.')
    pdf.set_font('Helvetica', '', 7)
    pdf.set_text_color(30, 30, 30)
    pdf.multi_cell(0, 3.3, text)
    pdf.ln(0.5)
    # Page break if near bottom
    if pdf.get_y() > 255:
        pdf.add_page()
        pdf.set_font('Helvetica', 'B', 10)
        pdf.set_text_color(0, 51, 102)
        pdf.cell(0, 6, 'SECTION 1 CONTINUED -- 50 RULES', ln=True)
        pdf.set_draw_color(0, 102, 204)
        pdf.line(10, pdf.get_y(), 200, pdf.get_y())
        pdf.ln(2)
        pdf.set_font('Helvetica', '', 7)

# ============== SECTION 2: AGENCY LINKS ==============
pdf.add_page()
pdf.set_font('Helvetica', 'B', 14)
pdf.set_text_color(0, 51, 102)
pdf.cell(0, 8, 'SECTION 2: DIRECT AGENCY LINKS & HOW TO APPLY', ln=True)
pdf.set_draw_color(0, 102, 204)
pdf.set_line_width(0.5)
pdf.line(10, pdf.get_y(), 200, pdf.get_y())
pdf.ln(2)

pdf.set_font('Helvetica', 'B', 9)
pdf.set_text_color(0, 60, 120)
headers = ['Agency / Platform', 'URL / Search', 'Adult + Regular?', 'Text / Call / Phone', 'Computer?', 'Key Barrier']
col_w = [52, 48, 26, 26, 24, 24]
# Header row
pdf.set_fill_color(0, 51, 102)
pdf.set_text_color(255, 255, 255)
for h, w in zip(headers, col_w):
    pdf.cell(w, 7, h, border=1, fill=True)
pdf.ln()

rows = [
    ['Texting Factory', 'textingfactory.com/chat-operator-job/', 'Yes (both)', 'Text', 'Yes', '18+ / ID / 25 WPM'],
    ['Chat Recruit', 'chatrecruit.com/our_models', 'Yes (adult + psychic + reg)', 'Text / Phone', 'Yes / Phone', '18+ / UK-based'],
    ['LiveLines UK', 'livelinesukjobs.co.uk/chat-line-operator-jobs/', 'Adult chatline / psychic', 'Text / Call', 'Phone OK', 'Adult-chat open'],
    ['Cloudworkers', 'cloudworkers.company/en/job-description', 'Yes (adult + reg)', 'Text', 'Yes', '18+ / review pay first'],
    ['TexKings', 'texkings.com/', 'Yes (adult + reg)', 'Text', 'Yes', '18+ / 25 WPM / open to adult'],
    ['Text 121 Chat', 'Search: Text 121 Chat operator apply', 'Adult + customer service', 'Text / Phone', 'Yes / Phone', 'Message quotas'],
    ['FlirtBucks', 'Search: FlirtBucks chat operator apply', 'Adult text chat', 'Text', 'Yes', '40 WPM / US/UK/CA/AU'],
    ['TaskUs', 'taskus.com/careers', 'Regular (SFW) mostly', 'Text / Call / Chat', 'Yes', 'Quick hire / basic req'],
    ['Arise', 'arise.com/', 'Can include adult-adjacent clients', 'Call / Chat', 'Yes', 'Contract / self-employed'],
    ['Emoderator / Chatwriters', 'Search: Emoderator chat operator', 'Varies by client', 'Text / Review', 'Yes', 'Contract / assessment'],
    ['ModSquad', 'modsquad.com/careers', 'Mostly SFW / brand', 'Text / Community', 'Yes', 'Junior roles available'],
    ['Appen / TELUS / Remotasks', 'appen.com/apply / remotasks.com', 'Content moderation / review', 'Text / Image', 'Yes', 'Assessment / microtask'],
    ['Amazon MTurk', 'mturk.com', 'Moderation tasks only', 'Text / Task', 'Yes', 'Amazon account / lowest bar'],
]

pdf.set_font('Helvetica', '', 6.5)
pdf.set_text_color(30, 30, 30)
for row in rows:
    # Check page break
    if pdf.get_y() > 238:
        pdf.add_page()
        pdf.set_font('Helvetica', 'B', 9)
        pdf.set_text_color(0, 51, 102)
        pdf.cell(0, 6, 'SECTION 2 CONTINUED -- AGENCY LINKS', ln=True)
        pdf.set_draw_color(0, 102, 204)
        pdf.line(10, pdf.get_y(), 200, pdf.get_y())
        pdf.ln(2)
        pdf.set_font('Helvetica', '', 6.5)
        pdf.set_text_color(30, 30, 30)
    for text, w in zip(row, col_w):
        pdf.cell(w, 6, text, border=0.5, align='L')
    pdf.ln()

# ============== SECTION 3: SAFETY / WARNINGS ==============
pdf.add_page()
pdf.set_font('Helvetica', 'B', 14)
pdf.set_text_color(0, 51, 102)
pdf.cell(0, 8, 'SECTION 3: SAFETY, Warnings, TAX & BOUNDARIES', ln=True)
pdf.set_draw_color(0, 102, 204)
pdf.set_line_width(0.5)
pdf.line(10, pdf.get_y(), 200, pdf.get_y())
pdf.ln(3)

warnings = [
    'Age: 18+ and government-ID verification is universal across adult-context agencies.',
    'Payment scams: Cloudworkers and similar agencies have reported late/short/non-payment (Glassdoor / Reddit). Verify rate and schedule before starting.',
    'Never pay to apply or train; legitimate agencies do not charge applicants.',
    'Adult-context = text-based flirtation / roleplay / conversation; clarify exactly which streams you get (fantasy, casual, mixed).',
    'Set hard boundaries: you can refuse messages/topics that cross your limits; document and escalate if pressured.',
    'Work anonymously: never use real name, address, or personal details in chats; stay inside the agency portal.',
    'Record-keeping: save agreement, rate sheet, and pay stubs; you are usually a contractor (1099 / self-employed tax).',
    'Computer / Phone: adult-context text jobs need a computer/phone with internet; calling/video are separate categories.',
    'Privacy: work in a private space; do not let others view your screen or overhear messages.',
    'No off-platform chats: do not move conversations to personal apps; all exchanges stay inside the agency system.',
    'Confidentiality agreements are standard; explain your work to anyone in your household if they might see your screen.',
    'If you want computer-free / no-computer work, ask explicitly for phone/chatline-only roles (LiveLines UK, some Text 121 roles).',
]

pdf.set_font('Helvetica', '', 9)
pdf.set_text_color(40, 40, 40)
for i, w in enumerate(warnings, 1):
    pdf.set_font('Helvetica', 'B', 9)
    pdf.set_text_color(0, 102, 204)
    pdf.cell(8, 5, f'{i}.')
    pdf.set_font('Helvetica', '', 9)
    pdf.set_text_color(40, 40, 40)
    pdf.multi_cell(0, 4.5, w)
    pdf.ln(1)

# ============== SECTION 4: QUICK REFERENCE ==============
pdf.add_page()
pdf.set_font('Helvetica', 'B', 14)
pdf.set_text_color(0, 51, 102)
pdf.cell(0, 8, 'SECTION 4: QUICK REFERENCE', ln=True)
pdf.set_draw_color(0, 102, 204)
pdf.set_line_width(0.5)
pdf.line(10, pdf.get_y(), 200, pdf.get_y())
pdf.ln(2)

pdf.set_font('Helvetica', '', 9)
pdf.set_text_color(40, 40, 40)
items = [
    'Adult-context text-only: Texting Factory, Chat Recruit, LiveLines UK, Cloudworkers, TexKings, Text 121, FlirtBucks.',
    'Regular / customer service chat with calling: TaskUs, Concentrix, Teleperformance, Alorica, TTEC, Apple At Home Advisor.',
    'Content moderation / review: Appen, ModSquad (entry), Remotasks, OneSpace, Amazon MTurk, Scale AI.',
    'Requires computer + internet: All web-chat and moderation roles.',
    'No computer required / phone-only: Some LiveLines UK, some chatline roles; ask explicitly.',
    'Lowest barrier / fastest start: Amazon MTurk (no interview); Remotasks / OneSpace (quick sign-up); BPO chat agents (1-3 weeks); ModSquad junior roles.',
    'Adult-context rules explained in Section 1 (1-25) cover job mechanics -- they do not describe sexual content or conversation scripts.',
    'If you want ONLY regular (SFW), avoid agencies that explicitly advertise adult/fantasy streams.',
    'Always ask: per-message or hourly rate? Weekly / monthly pay? Quota? Training time? Contract or employee?',
    'Keep records for 6 months minimum; do not rely on verbal promises for pay.',
]
for item in items:
    pdf.cell(3, 4, chr(149))
    pdf.multi_cell(0, 4, item)
    pdf.ln(0.5)

pdf.output('/home/user/chat_work_guide.pdf')
print('Master PDF saved to /home/user/chat_work_guide.pdf')
