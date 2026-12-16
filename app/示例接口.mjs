const film={vod_id:'demo',vod_name:'CatTV JS 接口示例',vod_remarks:'本地示例'}
export default {
 home:()=>({list:[film]}),
 search:word=>({list:film.vod_name.includes(word)?[film]:[]}),
 detail:id=>({list:[{...film,vod_play_from:'示例',vod_play_url:'第一集$demo'}]}),
 play:(flag,id)=>({parse:0,url:'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8'})
}
