import sys,json,os,hashlib,contextlib,inspect,types
from pathlib import Path
from urllib.parse import urljoin,urlsplit
import requests,json5
def web(url):
    return urlsplit(url).scheme in ('http','https')
def read(url,**params):
    if not web(url):
        raise ValueError('只接受 HTTP 或 HTTPS 地址')
    r=requests.get(url,params=params,timeout=12)
    r.raise_for_status()
    return r.content.decode('utf-8-sig')
def parse(s):
    try:return json.loads(s)
    except ValueError:return json5.loads(s)
import re
def cat_call(q):
    root=q.get('root') or q.get('site',{}).get('root') or ('http://127.0.0.1:'+str(int(q['port'])))
    op=q['op']
    if op=='catalog':
        r=requests.get(root+'/config',timeout=12);r.raise_for_status()
        data=r.json()
        entries=data.get('video',data).get('sites',[])
        return [dict(name=x.get('name') or x['api'],api=x['api']) for x in entries if re.fullmatch(r'/[\w./-]+',x.get('api','')) and '..' not in x['api']]
    api=q['route']
    if '..' in api or not re.fullmatch(r'/[\w./-]+',api):raise ValueError('站点路径无效')
    arg=q.get('arg','')
    payload={'category':{'id':arg,'page':max(1,int(q.get('page',1))),'filters':{},'extend':{},'filter':True},'home':{'filter':True},'search':{'wd':arg,'quick':False,'page':1},'detail':{'id':arg},'play':{'id':arg,'flag':q.get('flag',''),'flags':[]}}[op]
    r=requests.post(root+api+'/'+op,json=payload,timeout=16)
    if not r.ok:raise ValueError('该站点请求失败（HTTP %s），请切换站点重试'%r.status_code)
    return r.json()

def prepare_cat(url):
    import tempfile
    u=urlsplit(url)
    expected=None
    if u.path.lower().endswith('.md5'):
        expected=read(url).strip().split()[0].lower()
        if not re.fullmatch('[a-f0-9]{32}',expected):raise ValueError('校验文件格式不正确')
        url=u._replace(path=u.path[:-4]).geturl()
    with requests.get(url,stream=True,timeout=10) as response:
        response.raise_for_status()
        code=bytearray()
        for block in response.iter_content(65536):
            code.extend(block)
            if len(code)>48*1024*1024:raise ValueError('猫源脚本过大')
    if expected and hashlib.md5(code).hexdigest()!=expected:raise ValueError('猫源脚本与 MD5 不一致，已停止导入')
    if not code or code.lstrip().startswith(b'<'):raise ValueError('地址未返回 JS 文件')
    digest=hashlib.sha256(code).hexdigest()
    folder=Path(os.environ['LOCALAPPDATA'])/'CatTV.Windows.Sources'/digest
    folder.mkdir(parents=True,exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=folder,delete=False) as temp:temp.write(code)
    os.replace(temp.name,folder/'index.js')
    return dict(digest=digest,host=u.hostname,checked=bool(expected))

# Same age bands as the mobile 1.4.0 AgeCert table.
AGE_CODES={"G": 0, "PG": 1, "PG-13": 2, "R": 3, "NC-17": 4, "TV-Y": 0, "TV-Y7": 1, "TV-G": 0, "TV-PG": 1, "TV-14": 2, "TV-MA": 4, "0+": 0, "6+": 1, "12+": 2, "15+": 3, "18+": 4, "普遍級": 0, "保護級": 1, "輔12級": 2, "輔15級": 3, "限制級": 4, "I": 0, "IIA": 2, "IIB": 3, "III": 4, "PG13": 2, "NC16": 3, "M18": 4, "R21": 4, "P13": 2, "18PA": 4, "18PL": 4, "18SG": 4, "18SX": 4, "U": 0, "UA": 2, "A": 4, "SU": 0, "13+": 2, "17+": 3, "21+": 4, "12A": 2, "15A": 3, "R18": 4, "X18+": 4, "MA15+": 3, "RP13": 2, "14A": 2, "18A": 3, "E": 0, "M": 2, "PG12": 2, "R15+": 3, "R18+": 4, "ALL": 0, "SAM13": 2, "SAM16": 3, "SAM18": 4, "R-13": 2, "R-16": 3, "R-18": 4, "C13": 2, "C16": 3, "C18": 4, "TP": 0, "-10": 1, "-12": 2, "-16": 3, "-18": 4, "M/4": 0, "M/6": 1, "M/12": 2, "M/14": 2, "M/16": 3, "M/18": 4, "ATP": 0, "TE": 0, "L": 0, "B": 1, "B15": 3, "C": 4, "D": 4, "K": 0, "K12": 2, "K15": 3, "K18": 4, "T": 0, "AL": 0, "K-7": 1, "K-11": 2, "K-15": 3, "K-18": 4, "XXX": 4, "ADULT": 4}

def mobile_level(raw,region):
    code=raw.strip().upper().replace(' ','').replace('　','')
    if not code or code in ('NR','UR','UNRATED'):return None
    if code=='A':return 4 if region=='IN' else 0
    if code in AGE_CODES:return AGE_CODES[code]
    n=re.match(r'[0-9]+',code) or re.search(r'[0-9]{1,2}',code)
    if n and len(n.group())<10:return sum(int(n.group())>=t for t in (6,12,15,18))
    if '18' in code or 'ADULT' in code or 'XXX' in code or code.startswith('R'):return 4
    if '16' in code or '15' in code:return 3
    if any(x in code for x in ('14','13','12')):return 2
    if 'PG' in code or '7' in code or '6' in code:return 1
    if code.startswith(('G','U','T','L')) or code=='ALL':return 0

def mobile_tw(raw):
    code=raw.strip()
    if code in ('0','6','12','15','18'):code+='+'
    if code=='R':code='18+'
    if '普遍' in code or '0+' in code or code=='G':return 0
    if '保護' in code or '保护' in code or '6+' in code or code=='P':return 1
    if '輔12' in code or '辅12' in code or '12+' in code:return 2
    if '輔15' in code or '辅15' in code or '15+' in code:return 3
    if '限制' in code or '18+' in code:return 4

def mobile_hint(hit):
    if hit.get('adult') is True:return 4
    genres=[x for x in hit.get('genres') or [] if isinstance(x,dict)]
    ids={g.get('id') for g in genres}
    if 27 in ids:return 3
    if ids & {28,12,14,878,10759,10765,10752,37,80,9648,53,10768}:return 2
    if ids & {10751,10764,10767,35,18,10749,99,10402,36}:return 1
    if 10762 in ids:return 0
    names={g.get('name') for g in genres}
    if '恐怖' in names:return 3
    if names & {'犯罪','悬疑','惊悚','动作','战争'}:return 2
    if names & {'真人秀','真人实境秀','家庭','纪录片','喜剧','剧情','Reality'}:return 1

def age_certifications(hit,kind):
    regions={}
    for field in ('release_dates','content_ratings'):
        for row in (hit.get(field) or {}).get('results') or []:
            region=row.get('iso_3166_1','')
            if not re.fullmatch('[A-Z]{2}',region or '') or region in regions:continue
            dates=row.get('release_dates')
            values=[x.get('certification') for x in dates] if isinstance(dates,list) else [row.get('rating')]
            for value in values:
                if isinstance(value,str) and value.strip() and value not in ('NR','UR','Unrated'):
                    regions[region]=value
                    break
    raw=regions.get('US','')
    us=raw.strip().upper().replace(' ','')
    allowed=('TV-Y7','TV-Y','TV-G','TV-PG','TV-14','TV-MA') if raw.startswith('TV-') else ('G','PG','PG-13','R','NC-17')
    if us not in allowed:us=''
    origin=list(hit.get('origin_country') or [])+[x.get('iso_3166_1') for x in hit.get('production_countries') or []]
    for country in dict.fromkeys(origin+['US','TW']+list(regions)):
        level=mobile_level(regions.get(country,''),country)
        if level is not None:break
    if level is None:level=mobile_hint(hit)
    return dict(US=us,TW=mobile_tw(regions.get('TW','')),level=level,kind=kind)

def metadata(q):
    p=q['p']
    base=p['api'].rstrip('/')
    if not (base.startswith('https://') or urlsplit(base).hostname in ('localhost','127.0.0.1')):raise ValueError('请检查 API 地址')
    headers={}
    params={'language':p['lang']}
    key=q['key']
    if re.fullmatch('[a-fA-F0-9]{32}',key):params['api_key']=key
    else:headers['Authorization']='Bearer '+key
    def get(path,**extra):
        r=requests.get(base+'/'+path,params={**params,**extra},headers=headers,allow_redirects=False,timeout=7)
        if r.status_code!=200:raise ValueError('TMDB HTTP '+str(r.status_code))
        return r.json()
    if q.get('test'):return get('movie/550')
    if q.get('person'):
        person=int(q['person'])
        items=get('person/'+str(person)+'/combined_credits').get('cast',[])
        rows=[]
        seen=set()
        for x in sorted(items,key=lambda x:x.get('popularity') or 0,reverse=True):
            name=x.get('title') or x.get('name')
            k=x.get('media_type')
            if not name or x.get('adult') or k not in ('movie','tv') or (k,x['id']) in seen:continue
            seen.add((k,x['id']))
            rows.append(dict(title=name,year=(x.get('release_date') or x.get('first_air_date') or '')[:4],posterPath=x.get('poster_path'),mediaType=k,tmdbId=x['id']))
            if len(rows)>=80:break
        return rows
    if q.get('studio'):
        kind=q['type']
        if kind not in ('movie','tv'):raise ValueError('类型无效')
        field='with_networks' if kind=='tv' and q.get('net') else 'with_companies'
        date='first_air_date' if kind=='tv' else 'primary_release_date'
        opts={field:'|'.join(str(int(x)) for x in q['ids'][:25]),'page':max(1,min(500,int(q['page']))),'include_adult':'false','sort_by':{'热度':'popularity.desc','最新':date+'.desc','评分':'vote_average.desc','热门新作':'popularity.desc','即将上映':date+'.asc','经典高分':'vote_average.desc'}[q['order']]}
        if q.get('year'):opts['first_air_date_year' if kind=='tv' else 'primary_release_year']=int(q['year'])
        if q['order']=='评分':opts['vote_count.gte']=10
        from datetime import date as Day,timedelta
        now=Day.today()
        if q['order']=='热门新作':
            opts[date+'.gte']=str(now-timedelta(days=180));opts[date+'.lte']=str(now)
        elif q['order']=='即将上映':
            opts[date+'.gte']=str(now+timedelta(days=1));opts[date+'.lte']=str(now+timedelta(days=365))
        elif q['order']=='经典高分':
            opts[date+'.lte']=str(now-timedelta(days=3650));opts['vote_count.gte']=100;opts['vote_average.gte']=7
        data=get('discover/'+kind,**opts)
        rows=[]
        for x in data.get('results',[]):
            name=x.get('title') or x.get('name')
            if not name:continue
            dt=x.get('release_date') or x.get('first_air_date') or ''
            rows.append(dict(title=name,tmdbId=x['id'],mediaType=kind,posterPath=x.get('poster_path'),year=dt[:4],date=dt,score=x.get('vote_average'),popularity=x.get('popularity')))
        return dict(rows=rows,more=opts['page']<min(500,data.get('total_pages',1)))
    kind=q.get('type')
    lang=p['lang'].split('-')[0]
    def details(kind,mid):
        return get(kind+'/'+str(int(mid)),append_to_response=('credits,' if q.get('people') else '')+('images' if p.get('ageMode')=='OFF' else 'images,'+('release_dates' if kind=='movie' else 'content_ratings')),include_image_language=','.join(dict.fromkeys([lang,'null','en'])))
    if str(q.get('tmdbId','')).isdigit() and kind in ('movie','tv'):
        hit=details(kind,q['tmdbId'])
    else:
        data=get('search/multi',query=q['title'])
        hits=[x for x in data.get('results',[]) if x.get('media_type') in ('movie','tv') and (kind not in ('movie','tv') or x['media_type']==kind) and q['title'] in [x.get(k) for k in ('title','name','original_title','original_name')] and (not q['year'].isdigit() or str(x.get('release_date') or x.get('first_air_date')).startswith(q['year']))]
        if len(hits)!=1:return {}
        hit=hits[0];kind=hit['media_type']
        try:hit.update(details(kind,hit['id']))
        except (requests.RequestException,ValueError,KeyError):pass
    images=hit.get('images') or {}
    def best(group,langs):
        rows=[x for x in images.get(group,[]) if x.get('iso_639_1') in langs and re.fullmatch(r'/[\w.-]+',str(x.get('file_path'))) and (group!='logos' or x['file_path'].lower().endswith(('.png','.webp','.svg')))]
        return max(rows,key=lambda x:(-langs.index(x.get('iso_639_1')),min(x.get('width') or 0,3840),x.get('vote_average') or 0),default={}).get('file_path')
    def landscape(x):
        w,h=x.get('width') or 0,x.get('height') or 0
        ratio=x.get('aspect_ratio') or (w/h if h else 16/9)
        return 1.35<=ratio<=2.65 and re.fullmatch(r'/[\w.-]+',str(x.get('file_path')))
    clean=[x for x in images.get('backdrops',[]) if x.get('iso_639_1','missing') in (None,'','und','zxx') and landscape(x)]
    clean.sort(key=lambda x:(min(x.get('width') or 0,3840),x.get('vote_average') or 0),reverse=True)
    paths=list(dict.fromkeys(x['file_path'] for x in clean))[:8 if q.get('people') else 3]
    hit['backdrop_path']=paths[0] if paths else best('backdrops',[lang,'en']) or hit.get('backdrop_path')
    tagged=not paths and any(x.get('file_path')==hit.get('backdrop_path') and x.get('iso_639_1') for x in images.get('backdrops',[]))
    hit['logo_path']=best('logos',[lang,'en',None])
    scores={'tmdb':hit.get('vote_average')}
    if q.get('mdb') and p.get('scores'):
        try:
            path='show' if kind=='tv' else 'movie'
            r=requests.get('https://api.mdblist.com/tmdb/'+path+'/'+str(int(hit['id']))+'/',params={'apikey':q['mdb']},timeout=5,allow_redirects=False)
            data=r.json()
            if isinstance(data,list):data=data[0]
            for row in data.get('ratings',[]):
                k=row['source'].lower()
                if k in ('imdb','tomatoes','popcorn','trakt','metacritic'):scores[k]=row.get('value')
        except (requests.RequestException,ValueError,TypeError,KeyError,IndexError):pass
    result=dict(cleanBackdrops=paths,tagged=tagged,title=hit.get('title') or hit.get('name') or '',ratings=scores,overview=hit.get('overview',''))
    if q.get('people'):
        credits=hit.get('credits') or {}
        people=[]
        seen=set()
        def add(row,role):
            if not isinstance(row,dict):return
            name=str(row.get('name') or '').strip()
            key=(row.get('id') or name,role)
            if not name or key in seen:return
            seen.add(key)
            path=str(row.get('profile_path') or '')
            people.append(dict(personId=row.get("id"),name=name[:80],role=role,character=str(row.get('character') or '')[:90],photo=path if re.fullmatch(r'/[\w-]+\.(?:jpg|png|webp)',path) else ''))
        for x in credits.get('crew') or []:
            if isinstance(x,dict) and x.get('job')=='Director':add(x,'导演')
        for x in hit.get('created_by') or []:add(x,'主创')
        for x in (credits.get('cast') or [])[:24]:add(x,'演员')
        result['people']=people
        result['year']=str(hit.get('release_date') or hit.get('first_air_date') or '')[:4]
        result['genres']=[g['name'] for g in hit.get('genres') or [] if isinstance(g,dict) and g.get('name')][:3]
        result['countries']=hit.get('origin_country') or [r.get('iso_3166_1') for r in hit.get('production_countries') or [] if isinstance(r,dict)]
        result['minutes']=hit.get('runtime') or (hit.get('episode_run_time') or [0])[0]
        result['series']=kind=='tv'
    if p.get('ageMode')!='OFF':result['age']=age_certifications(hit,kind)
    for k in ('backdrop_path','poster_path','logo_path'):
        if re.fullmatch(r'/[\w.-]+',str(hit.get(k))):result[k]=hit[k]
    return result

def match_badges(q):
    groups=set();out=[]
    for name,pattern,group in q['rules']:
        if group in groups:continue
        try:
            if re.search(pattern,q['text'],re.I):
                out.append(name);groups.add(group)
                if len(out)==6:break
        except re.error:continue
    return out


def import_mobile(path):
    import sqlite3
    file=Path(path)
    if file.stat().st_size>128*1024*1024:raise ValueError('备份过大')
    with file.open('rb') as f:sql=f.read(16)==b'SQLite format 3\0'
    connection=None
    if sql:
        connection=sqlite3.connect(file.resolve().as_uri()+'?mode=ro&immutable=1',uri=True)
        connection.row_factory=sqlite3.Row
        connection.execute('pragma trusted_schema=OFF')
        connection.execute('pragma query_only=ON')
        tables={r[0].lower() for r in connection.execute("select name from sqlite_master where type='table'")}
        if not {'vodrecord','vodcollect'}<=tables:raise ValueError('未找到 CatTV 历史和收藏表')
        history=[dict(r) for r in connection.execute('SELECT sourceKey,vodId,dataJson,updateTime FROM vodRecord ORDER BY updateTime DESC LIMIT 500')]
        likes=[dict(r) for r in connection.execute('SELECT name,updateTime FROM vodCollect ORDER BY updateTime DESC LIMIT 500')]
        index={}
    else:
        if file.stat().st_size>16*1024*1024:raise ValueError('手机备份超过 16 MB')
        snap=json.loads(file.read_text('utf-8-sig'))
        if snap.get('version')!=1:raise ValueError('仅支持 CatTV 手机版 v1 备份格式')
        history,likes=snap['history'],snap['favorites']
        if not isinstance(history,list) or not isinstance(likes,list):raise ValueError('记录格式不正确')
        history=sorted((x for x in history if isinstance(x,dict)),key=lambda x:int(x.get('updateTime') or 0),reverse=True)
        likes=sorted((x for x in likes if isinstance(x,dict)),key=lambda x:int(x.get('updateTime') or 0),reverse=True)
        index=snap.get('progressIndex',{})
        positions={k.lower():v for k,v in snap.get('positions',{}).items()}
    def position(key):
        h=hashlib.md5(key.encode()).hexdigest()
        if sql:
            if 'cache' not in tables:return 0
            row=connection.execute('SELECT data FROM cache WHERE key IN (?,?) LIMIT 1',(h,h.upper())).fetchone()
            v=row[0] if row else None
            if not isinstance(v,bytes) or not v.startswith(b'\xac\xed\x00\x05sr\x00\x0ejava.lang.Long') or len(v)!=82:return 0
            n=int.from_bytes(v[-8:],'big',signed=True)
        else:n=positions.get(h,0)
        return int(n)/1000 if isinstance(n,(float,int)) and 0<n<864000000 else 0
    result=[]
    for record in history[:500]:
        try:
            data=json.loads(record.get('dataJson') or '{}')
            name=str(data.get('name') or '').strip()
            if not name:continue
            flag=str(data.get('playFlag') or '')
            idx=int(data.get('playIndex') or 0)
            prefix=str(data.get('sourceKey') or record['sourceKey'])+str(data.get('id') or record['vodId'])+flag+str(idx)
            episode=str(data.get('playNote') or '')
            pos=position(prefix+episode) if episode else 0
            if not pos and not episode:
                for raw in index.values():
                    matches=[s for s in json.loads(raw).get('eps',[]) if s.startswith(prefix) and s[len(prefix):] and not s[len(prefix)].isdigit()]
                    if len(matches)==1:
                        episode=matches[0][len(prefix):];pos=position(matches[0]);break
            result.append(dict(title=name[:140],year=str(data.get('year') or '')[:4],episode=episode[:90],updated=int(record.get('updateTime') or 0),pos=pos))
        except (TypeError,KeyError,ValueError,AttributeError):continue
    if connection:connection.close()
    return dict(history=result,likes=[dict(title=x['name'][:140],year='',episode='',updated=int(x.get('updateTime') or 0),pos=0) for x in likes[:500] if isinstance(x,dict) and isinstance(x.get('name'),str) and x['name'].strip()])

def download_release(q):
    import tempfile
    info=run(dict(op='checkUpdate',url=q['url']))
    if not info.get('package') or info['sha256']!=q['sha256'] or info['version']!=q['version']:raise ValueError('更新清单已变动，请重新检查')
    folder=Path(os.environ['LOCALAPPDATA'])/'CatTV.Windows'/'Updates'
    folder.mkdir(parents=True,exist_ok=True)
    target=folder/('CatTV-Windows-'+info['version']+'.msi')
    h=hashlib.sha256()
    with tempfile.NamedTemporaryFile(dir=folder,delete=False) as temp:
        name=temp.name
    try:
        with requests.get(info['package'],stream=True,timeout=12,allow_redirects=False) as r,open(name,'wb') as f:
            if r.status_code!=200:raise ValueError('下载未成功')
            for b in r.iter_content(131072):
                if f.tell()+len(b)>350*1024*1024:raise ValueError('安装包过大')
                h.update(b);f.write(b)
        with open(name,'rb') as f:
            if h.hexdigest()!=info['sha256'] or f.read(8)!=bytes.fromhex('d0cf11e0a1b11ae1'):raise ValueError('安装包校验不通过')
        os.replace(name,target)
    finally:
        if os.path.exists(name):os.remove(name)
    return dict(version=info['version'])

def read_selected_backup(q):
    import time
    file=Path(q['path'])
    def state():
        stat=file.stat()
        return str(stat.st_mtime_ns)+'-'+str(stat.st_size)+'-'+str(stat.st_ino)
    try:
        before=state()
        if before==q.get('revision'):return dict(unchanged=True)
        size=file.stat().st_size
        if size>128*1024*1024:raise ValueError('备份超过 128 MB')
        if q.get('monitor') and time.time()-file.stat().st_mtime<3:return dict(busy=True)
        with file.open('rb') as f:
            sqlite=f.read(16)==b'SQLite format 3\0'
        if q.get('source')=='phone' and sqlite:raise ValueError('请选择手机版 JSON 备份')
        if q.get('source')=='tv' and not sqlite:raise ValueError('请选择 TV 数据库备份副本')
        if sqlite and any(Path(str(file)+s).exists() for s in ('-wal','-journal')):
            raise ValueError('请使用已导出的数据库副本，避免读取写入中的数据库')
        data=import_mobile(file)
        if before!=state():return dict(busy=True)
        if not data['history'] and not data['likes']:raise ValueError('没有可导入的记录')
        return dict(revision=before,**data)
    except FileNotFoundError:raise ValueError('文件暂不可用，请检查同步目录')
    except PermissionError:raise ValueError('暂时无法读取备份')
    except (KeyError,TypeError,json.JSONDecodeError,UnicodeDecodeError,AttributeError):
        raise ValueError('备份不完整或格式不兼容')


def run(q):
    if q['op']=='brandFeed':
        u=urlsplit(q['url'])
        if u.scheme!='https' or not u.hostname or u.username is not None:raise ValueError('请使用 HTTPS 厂牌目录')
        with requests.get(q['url'],stream=True,timeout=9,allow_redirects=False) as r:
            if r.status_code!=200:raise ValueError('厂牌目录请求失败')
            data=bytearray()
            for chunk in r.iter_content(65536):
                data.extend(chunk)
                if len(data)>1500000:raise ValueError('厂牌目录过大')
            return json.loads(data.decode('utf-8-sig'))
    if q['op']=='readBackup':return read_selected_backup(q)
    if q['op']=='importMobile':return import_mobile(q['path'])
    if q['op']=='downloadUpdate':return download_release(q)

    if q['op']=='checkUpdate':
        u=urlsplit(q['url'])
        if u.scheme!='https' or not u.hostname or u.username or u.password:raise ValueError('更新地址无效')
        with requests.get(q['url'],timeout=7,stream=True,allow_redirects=False) as r:
            if r.status_code!=200:raise ValueError('无法获取更新清单')
            raw=bytearray()
            for chunk in r.iter_content(8192):
                raw.extend(chunk)
                if len(raw)>65536:raise ValueError('更新清单过大')
            data=json.loads(raw)
        page=urlsplit(data['page'])
        if data.get('app')!='CatTV.Windows' or not re.fullmatch(r'[0-9]+[.][0-9]+[.][0-9]+',data['version']) or page.scheme!='https' or not page.hostname or page.username or page.password:raise ValueError('不是有效的 Windows 更新清单')
        result=dict(version=data['version'],page=data['page'])
        pkg=data.get('package','')
        if pkg and urlsplit(pkg).scheme=='https' and urlsplit(pkg).netloc==u.netloc and re.fullmatch('[a-fA-F0-9]{64}',data.get('sha256','')):
            result.update(package=pkg,sha256=data['sha256'].lower())
        return result
    if q['op']=='metadata':return metadata(q)
    if q['op']=='badges':return match_badges(q)
    op=q['op']
    if op=='import':
        url=q['url'].strip()
        if q.get('cat'):
            u=urlsplit(url)
            if not web(url) or not u.hostname:raise ValueError('请输入 HTTP 或 HTTPS 猫源地址')
            if u.path.lower().endswith(('.js','.js.md5')):return prepare_cat(url)
            root=url.rstrip('/').removesuffix('/config')
            sites=cat_call(dict(op='catalog',root=root))
            if not sites:raise ValueError('该服务没有返回可用的猫源站点')
            return [dict(kind='cat',name='猫源 · '+u.netloc,api=root,root=root,routes=sites)]
        path=Path(url)
        if not q.get('local') or path.suffix.lower() not in ('.js','.mjs','.cjs','.py') or not path.is_file():
            raise ValueError('请选择本地 JS 或 Python 脚本')
        return [dict(kind='py' if path.suffix.lower()=='.py' else 'js',name=path.stem,api=str(path.resolve()))]
    s=q['site'];api=s['api'];arg=q.get('arg','')
    if s['kind']=='cat':
        try:return cat_call(q)
        except requests.ConnectionError:raise ValueError('猫源未连接，请在设置中重新启用')
    path=Path(api)
    if path.suffix.lower() not in ('.py','.js','.mjs','.cjs'):raise ValueError('脚本格式不受支持')
    code=path.read_bytes()
    fingerprint=hashlib.sha256(code+str(path.resolve()).encode()+json.dumps(s.get('ext','')).encode()).hexdigest()
    if q.get('trust')!=fingerprint:return dict(confirm=fingerprint)
    if s['kind']=='js':
        import subprocess
        runner=Path(__file__).with_name('script.mjs').resolve()
        msg=dict(op=op,arg=arg,flag=q.get('flag',''),ext=s.get('ext',''),page=q.get('page',1))
        proc=subprocess.run([str(runner.with_name('node.exe')),'--permission','--allow-fs-read='+str(path.resolve()),'--allow-fs-read='+str(runner),str(runner),str(path.resolve())],input=json.dumps(msg).encode(),stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=19,creationflags=subprocess.CREATE_NO_WINDOW)
        if proc.returncode:raise ValueError(proc.stderr.decode('utf8','replace')[:220] or 'JS 接口调用失败')
        return json.loads(proc.stdout)
    sys.path.append(str(path.parent))
    module=types.ModuleType('cattv_source');module.__file__=str(path);sys.modules[module.__name__]=module
    exec(compile(code,str(path),'exec'),module.__dict__)
    spider=module.Spider();spider.init(s.get('ext',''))
    if op=='search':
        fn=spider.searchContent
        return fn(arg,False,'1') if len(inspect.signature(fn).parameters)>=3 else fn(arg,False)
    if op=='detail':return spider.detailContent([arg])
    if op=='play':return spider.playerContent(q['flag'],arg,[])
    return spider.homeVideoContent() or spider.homeContent(False)
try:
    with contextlib.redirect_stdout(sys.stderr):
        result=run(json.loads(sys.stdin.buffer.read().decode('utf-8-sig')))
        if isinstance(result,str):result=parse(result)
    print(json.dumps(dict(data=result),ensure_ascii=True))
except requests.RequestException:
    print(json.dumps(dict(error='网络请求失败，请检查地址或稍后重试')))
except Exception as e:
    print(json.dumps(dict(error=str(e)[:260] or type(e).__name__)))


