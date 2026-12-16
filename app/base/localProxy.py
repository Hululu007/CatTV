class Proxy:
    def getUrl(self,*args):
        raise NotImplementedError("不支持 Android 本地代理")
    getPort=getUrl
