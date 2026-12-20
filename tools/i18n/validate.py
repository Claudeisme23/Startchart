"""Usage: python3 validate.py <code>. Checks work/i18n/<code>.json against en_source.json."""
import json,re,sys,os
D=os.path.dirname(os.path.abspath(__file__))
src=json.load(open(D+'/en_source.json')); fr=json.load(open(D+'/fr.json'))
code=sys.argv[1]; t=json.load(open(f'{D}/{code}.json'))
err=[];warn=[]
tags=lambda s: sorted(re.findall(r'</?[a-z0-9]+[^>]*>',s))
dol=lambda s: sorted(set(re.findall(r'\$\d',s)))
keep=lambda s: sorted(re.findall(r'[×✺◀▶∞◎⌗✓·]|\{c\}',s))
nums=lambda s: sorted(re.findall(r'\d+(?:[.,]\d+)?',s))
def cmp(path,e,x,fref=None):
    if not isinstance(x,str) or not x.strip(): err.append(f'{path}: empty/missing'); return
    if tags(e)!=tags(x): err.append(f'{path}: HTML tags differ')
    ref=fref if fref is not None else e
    if not path.startswith('PH.') and dol(ref)!=dol(x): err.append(f'{path}: $n placeholders {dol(ref)} vs {dol(x)}')
    if set(keep(e))-set(keep(x)) and path.split('.')[0] not in('PH',): warn.append(f'{path}: symbol lost {set(keep(e))-set(keep(x))}')
for k in ['code','name','mapName','mapText','langNote','langTitle']:
    if not t.get('meta',{}).get(k): err.append('meta.'+k+' missing')
if t.get('meta',{}).get('code')!=code: err.append('meta.code wrong')
for k in ['mapName','mapText']:
    if '{c}' not in t['meta'].get(k,''): err.append('meta.'+k+' needs {c}')
for k in ['11','12','13','14']:
    if not t['meta'].get('rank',{}).get(k): err.append('meta.rank.'+k)
n=t['meta'].get('num',{})
if not (isinstance(n.get('units'),list) and len(n['units'])==3 and 'thou' in n and 'dec' in n): err.append('meta.num bad')
for g,v in src['DATA'].items():
    tv=t.get('DATA',{}).get(g)
    if tv is None: err.append('DATA.'+g+' missing'); continue
    if isinstance(v,list):
        if len(tv)!=len(v): err.append(f'DATA.{g} length'); continue
        for i,(a,b) in enumerate(zip(v,tv)):
            if isinstance(a,list):
                if not isinstance(b,list) or len(a)!=len(b): err.append(f'DATA.{g}[{i}] shape'); continue
                for j,(x,y) in enumerate(zip(a,b)): cmp(f'DATA.{g}[{i}][{j}]',x,y)
            else: cmp(f'DATA.{g}[{i}]',a,b)
    else:
        for i,a in v.items():
            b=tv.get(i)
            if isinstance(a,list):
                if not isinstance(b,list) or len(a)!=len(b): err.append(f'DATA.{g}.{i} shape'); continue
                for j,(x,y) in enumerate(zip(a,b)):
                    cmp(f'DATA.{g}.{i}[{j}]',x,y)
                    if nums(x)!=nums(y) and code not in(): pass
            else: cmp(f'DATA.{g}.{i}',a,b)
for k in src['PH']:
    cmp('PH.'+repr(k),k,t.get('PH',{}).get(k))
for name in ['PAT','WORDS','HTML_PAT']:
    S=src[name]; T=t.get(name,[]); F=fr[name]
    if len(S)!=len(T): err.append(f'{name}: {len(T)} entries, need {len(S)}'); continue
    for i,(a,b) in enumerate(zip(S,T)):
        if b[0]!=a[0]: err.append(f'{name}[{i}]: regex source changed'); continue
        try: re.compile(b[0].replace('(?<','(?P<'))
        except Exception as ex: pass
        x=b[1]
        if not isinstance(x,str) or not x.strip(): err.append(f'{name}[{i}] empty'); continue
        ngroups=re.compile(a[0]).groups
        used=set(int(m) for m in re.findall(r'\$(\d)',x))
        need=set(int(m) for m in re.findall(r'\$(\d)',F[i][1]))
        if not need<=used: err.append(f'{name}[{i}] must use {sorted(need)} got {sorted(used)}')
        if any(u>ngroups for u in used): err.append(f'{name}[{i}] uses nonexistent group')
        if tags(F[i][1])!=tags(x): err.append(f'{name}[{i}] HTML tags differ')
for k in src['HTML']: cmp('HTML.'+k[:40],k,t.get('HTML',{}).get(k))
cmp('RULES',src['RULES'],t.get('RULES'))
same=[k for k in src['PH'] if t.get('PH',{}).get(k)==k and len(k)>3 and re.search('[a-z]{3}',k)]
print(f'{code}: {len(err)} errors'); [print(' ',e) for e in err[:60]]
print('warnings (fine if intended):',warn[:20]);print(f'note: {len(same)} PH entries identical to English (ok only for names/loanwords):',same[:30])
