"""Extract the quiz questions and answer key from the supplied Word document."""
import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile
from xml.etree import ElementTree as ET

W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


def plain(node):
    parts = [e.text or '' if e.tag == W + 't' else ' ' for e in node.iter()
             if e.tag in (W + 't', W + 'br', W + 'tab')]
    return re.sub(r'\s+', ' ', ''.join(parts)).strip()


def value(node, path):
    element = node.find('/'.join(W + part for part in path.split('/')))
    return element.get(W + 'val', '') if element is not None else ''


def marked(node):
    return any(e.get(W + 'val') == 'cyan' for e in node.iter(W + 'highlight'))


def matching(table, paragraph_number):
    rows = [
        [[plain(p) for p in cell.findall(W + 'p') if plain(p)] for cell in row.findall(W + 'tc')]
        for row in table.findall(W + 'tr')
    ]
    if paragraph_number == 1084:
        entries = [(action[0], number[0]) for number, action in rows[1:]]
        choices = [number[0] for number, _ in rows[1:]]
        entries = entries[1::2] + entries[::2]
    elif paragraph_number == 1658:
        entries = [(cause[0], effect[0]) for cause, effect in rows[1:]]
        choices = sorted(effect for _, effect in entries)
    else:
        choices = [cell[0] for cell in rows[0]]
        entries = [(label, category) for row in rows[1:]
                   for category, cell in zip(choices, row) for label in cell]
        entries.sort(key=lambda entry: entry[0].casefold())
    ids = {label: str(index) for index, label in enumerate(choices, 1)}
    return {'type': 'matching',
            'choices': [{'id': ids[label], 'label': label} for label in choices],
            'pairs': [{'label': label, 'correct': ids[key]} for label, key in entries]}


def convert(number, paragraph, blocks):
    prompt = re.sub(r'^\d+\.\s+', '', plain(paragraph))
    item = {'id': f'q-{number}', 'prompt': prompt}
    if blocks and blocks[0].tag == W + 'tbl':
        assert len(blocks) == 1
        return item | matching(blocks[0], number)
    if marked(paragraph):
        answer = ' '.join(plain(run) for run in paragraph.iter(W + 'r') if marked(run))
        assert not blocks and answer and prompt.endswith(answer)
        accepted = [answer]
        if number == 829:
            accepted += ['платформу, управление данными и модули', 'платформа, управление данными, модули',
                         'платформа, управление данными и модули']
        return item | {'prompt': prompt[:-len(answer)].rstrip(), 'type': 'text', 'accepted': accepted}
    options = [{'id': str(index), 'label': plain(block)} for index, block in enumerate(blocks, 1)]
    keys = [option['id'] for option, block in zip(options, blocks) if marked(block)]
    assert len(options) >= 2 and keys, (number, prompt)
    if number == 1489:
        item['alternatives'] = ['4']
        item['explanation'] = 'В документе выделен вариант о PowerPoint. Утверждение о Microsoft Word также верно.'
    return item | {'type': 'single' if len(keys) == 1 else 'multiple',
                   'options': options, 'correct': keys[0] if len(keys) == 1 else keys}


# Reviewed against the original question bank. Keep the original paragraph IDs
# of the retained questions so they still match saved results.
DUPLICATE_IDS = {
    'q-92', 'q-110', 'q-122', 'q-134', 'q-164', 'q-176', 'q-182', 'q-206',
    'q-230', 'q-252', 'q-270', 'q-276', 'q-341', 'q-365', 'q-443', 'q-449',
    'q-594', 'q-698', 'q-710', 'q-816', 'q-823', 'q-878', 'q-934', 'q-1324',
}


def deduplicate(lectures):
    """Apply editorial decisions for this version of the Word source."""
    for lecture in lectures:
        questions = {question['id']: question for question in lecture['questions']}
        if 'q-252' in questions:
            target = questions['q-248']
            duplicate = questions['q-252']
            target['prompt'] = 'Какие технологии и компоненты лежат в основе создания «умных вещей»?'
            # The two versions mark complementary correct answers.
            for option in duplicate['options']:
                option_id = str(len(target['options']) + 1)
                target['options'].append({'id': option_id, 'label': option['label']})
                if option['id'] == duplicate['correct']:
                    target['correct'].append(option_id)
        if 'q-1200' in questions:
            # The original stem repeats q-1194, but here the choices are kinds of text.
            questions['q-1200']['prompt'] = 'Какой вид текста характерен для мультимедийных ресурсов?'
        lecture['questions'] = [question for question in lecture['questions']
                                if question['id'] not in DUPLICATE_IDS]
    return lectures


def import_bank(source):
    with ZipFile(source) as archive:
        body = ET.fromstring(archive.read('word/document.xml')).find(W + 'body')
    lectures = []
    question = None
    active = False
    section = ''
    number = 0

    def finish():
        nonlocal question
        if question is not None:
            lectures[-1]['questions'].append(convert(*question))
            question = None

    for block in body:
        if block.tag == W + 'tbl':
            number += sum(1 for _ in block.iter(W + 'p'))
            if active:
                assert question is not None
                question[2].append(block)
            continue
        if block.tag != W + 'p':
            continue
        number += 1
        label = plain(block)
        style = value(block, 'pPr/pStyle')
        if not label:
            continue
        if style in ('1', '2', '3') or label.startswith('Учебное задание'):
            finish()
            active = style == '3' and label.startswith('Тест для самоконтроля')
            if style == '1':
                section = label
            if style == '2':
                topic_number, title = re.fullmatch(r'Тема (\d+\.\d+)\.? (.+)', label).groups()
                lectures.append({'id': 'topic-' + topic_number.replace('.', '-'),
                                 'title': f'{topic_number}. {title}', 'topic': section,
                                 'order': len(lectures) + 1, 'questions': []})
        elif active:
            list_id = value(block, 'pPr/numPr/numId')
            if (list_id and list_id != '38') or number == 122:
                finish()
                question = (number, block, [])
            else:
                assert question is not None, (number, label)
                question[2].append(block)
    finish()
    assert lectures and all(lecture['questions'] for lecture in lectures)
    return deduplicate(lectures)


if __name__ == '__main__':
    data = Path(__file__).resolve().parents[1] / 'src/entities/lecture/data'
    lectures = import_bank(Path(sys.argv[1]))
    for lecture in lectures:
        (data / (lecture['id'] + '.json')).write_text(
            json.dumps(lecture, indent=2, ensure_ascii=False) + '\n', encoding='utf-8'
        )
    print(f"{len(lectures)} topics, {sum(len(lecture['questions']) for lecture in lectures)} questions")
