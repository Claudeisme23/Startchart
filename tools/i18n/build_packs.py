import json,os,sys
D=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(D,'../../app/src/main/assets/lang')
os.makedirs(OUT,exist_ok=True)
for code in sys.argv[1:]:
    t=json.load(open(f'{D}/{code}.json'))
    js='/* Starchart language pack: %s (generated from tools/i18n/%s.json) */\n(self.SC_LANG_PACKS = self.SC_LANG_PACKS || {})[%s] = %s;\n'%(t['meta']['name'],code,json.dumps(code),json.dumps(t,ensure_ascii=False,separators=(',',':')))
    js=js.replace('</','<\\/')
    open(f'{OUT}/{code}.js','w').write(js); print(code,len(js))
