# QA for category SEO packs and queued articles named on the command line.
# Run: python3 seo/tools/qa_category_packs.py [article-slug ...]
import json,glob,re,sys,os
root=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
site=root+'/khaprail-website/content/'
prods={l.split('|')[0] for l in open(root+'/seo/catalogue-snapshot.txt') if '|' in l}
# Deleted by the client on 24 Dec 2026: never link to these.
prods-={'natural-terracotta-octagon-6x6-inch-kitchen-wall-tiles','natural-clay-bricks-kitchen-wall-tiles','natural-terracotta-multi-list-kitchen-wall-tiles'}
cats=set(open(root+'/seo/live-categories.txt').read().split())
blogs={os.path.basename(f)[:-5] for f in glob.glob(site+'blog/queue/*.json')}
BAN=['game-changing','revolutionary','cutting-edge','delve','leverage','fast-paced world','—']
def links(t):
    bad=[]
    for l in re.findall(r'\]\((/[^)]+)\)',t):
        m=re.match(r'/(products|categories|blog)/(.+)',l)
        if m and m[2] not in {'products':prods,'categories':cats,'blog':blogs}[m[1]]: bad.append(l)
        if not m and l not in('/contact','/products','/categories'): bad.append(l)
    return bad
def common(t):
    e=['banned '+b for b in BAN if b in t.lower()]
    if re.search(r'\b(rs\.?|pkr)\s*\d',t.lower()): e.append('price!')
    return e+['bad link '+l for l in links(t)]
bad=0; seen={}
for f in sorted(glob.glob(site+'categories/seo/*.json')):
    p=json.load(open(f)); full=p['intro']+' '+p['description']; e=common(json.dumps(p,ensure_ascii=False).replace('\\n','\n'))
    if p['slug'] not in cats: e.append('slug not live')
    if len(p['seo_title'])>45: e.append(f"title {len(p['seo_title'])}")
    if not 110<=len(p['meta_description'])<=155: e.append(f"meta {len(p['meta_description'])}")
    if p['focus_keyword'] not in full.lower(): e.append('focus missing')
    for k in p['secondary_keywords']:
        if 'pakistan' in k and k not in (full+p['seo_title']).lower(): e.append('missing '+k)
    if p['focus_keyword'] in seen: e.append('dup focus')
    seen[p['focus_keyword']]=1
    print('ERR' if e else 'OK ',p['slug'],len(full.split()),e); bad+=bool(e)
for s in sys.argv[1:]:
    a=json.load(open(site+f'blog/queue/{s}.json')); t=open(site+f'blog/queue/{s}.md').read(); e=common(t+json.dumps(a,ensure_ascii=False))
    if a['focus_keyword'] not in t.lower(): e.append('focus missing')
    if len(a['meta_title'])>60: e.append(f"title {len(a['meta_title'])}")
    if len(a['meta_description'])>155: e.append(f"meta {len(a['meta_description'])}")
    if s in t: e.append('self link')
    print('ERR' if e else 'OK ',s,len(t.split()),e); bad+=bool(e)
sys.exit(bool(bad))
