from base.spider import Spider as Base
class Spider(Base):
    def init(self,extend=''):self.extend=extend
    def homeVideoContent(self):return {'list':[{'vod_id':'sample','vod_name':'CatTV 接口测试片'}]}
    def searchContent(self,key,quick,pg='1'):
        return self.homeVideoContent() if key.lower() in 'cattv 接口测试片' else {'list':[]}
    def detailContent(self,ids):
        return {'list':[{'vod_name':'CatTV 接口测试片','vod_play_from':'示例线路','vod_play_url':'短片$demo'}]}
    def playerContent(self,flag,id,vipFlags):
        return {'parse':0,'url':'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4'}
