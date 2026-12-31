"""Run python microsoft_school.py YYYY-MM-DD --out /outside/repo
Optional --speech COURSE-ID renders nine MP3s using AZURE_SPEECH_REGION
and AZURE_SPEECH_KEY. Omit it for entirely offline Outlook exports.
Use a new output directory. Only public assignment rows are processed.
"""
from pathlib import Path
from datetime import date, datetime, timedelta, timezone
from html import escape
import argparse, os, re, urllib.request

def lessons():
    result = {}
    for file in sorted(Path(__file__).with_name('subjects').glob('*.md')):
        for section in re.split(r'^## ', file.read_text(encoding='utf8'), flags=re.M)[1:]:
            header, body = section.split('\n', 1)
            code, title = header.split(' · ', 1)
            if not re.fullmatch('[A-Z0-9-]+', code) or code in result:
                raise ValueError(header)
            table = body.split('###', 1)[0]
            rows = re.findall(r'^\| ([1-9]) \| ([^|\n]+) \| ([^|\n]+) \|$', table, re.M)
            if ''.join(r[0] for r in rows) != '123456789':
                raise ValueError(code)
            result[code] = title, rows
    return result

def fold(s):
    line = ''
    for c in s:
        if len((line+c).encode()) > 75:
            yield line
            line = ' '
        line += c
    yield line

def clean(s):
    return re.sub(r'([\\,;])', r'\\\1', s)

def calendar(code, rows, start):
    lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Blueback University//Study//EN']
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    for week, focus, task in rows:
        day = start + timedelta(weeks=int(week)-1)
        lines += ['BEGIN:VEVENT',f'UID:{code}-{start}-{week}@bluebackgaming.com',
                  'DTSTAMP:'+stamp, f'DTSTART;VALUE=DATE:{day:%Y%m%d}',
                  'TRANSP:TRANSPARENT',f'SUMMARY:{code} Week {week} - '+clean(focus),
                  'DESCRIPTION:'+clean(task),'END:VEVENT']
    return ''.join(s+'\r\n' for line in lines+['END:VCALENDAR'] for s in fold(line))

def narrate(text):
    region = os.environ['AZURE_SPEECH_REGION']
    if not re.fullmatch('[a-z0-9]+', region):
        raise ValueError('Invalid Speech region')
    xml = '<speak version="1.0" xml:lang="en-US"><voice name="en-US-JennyNeural">'+escape(text)+'</voice></speak>'
    req = urllib.request.Request(f'https://{region}.tts.speech.microsoft.com/cognitiveservices/v1',
        xml.encode(), {'Content-Type':'application/ssml+xml',
        'Ocp-Apim-Subscription-Key':os.environ['AZURE_SPEECH_KEY'],
        'X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3'})
    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self,*args):
            return None
    with urllib.request.build_opener(NoRedirect).open(req,timeout=45) as response:
        data = response.read()
        if not data or response.headers.get_content_type() != 'audio/mpeg':
            raise ValueError('Expected MP3')
        return data

if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('start',type=date.fromisoformat)
    p.add_argument('--out',type=Path,required=True)
    courses = lessons()
    p.add_argument('--speech',choices=courses)
    a = p.parse_args()
    a.out.mkdir(parents=True,exist_ok=False)
    for code,(title,rows) in courses.items():
        (a.out/(code+'.ics')).write_bytes(calendar(code,rows,a.start).encode())
        if code == a.speech:
            for week,focus,task in rows:
                (a.out/f'{code}-{week}.mp3').write_bytes(narrate(f'{title}. Week {week}. {focus}. {task}'))
