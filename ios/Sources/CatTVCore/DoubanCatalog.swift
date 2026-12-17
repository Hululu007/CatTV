import Foundation

public extension SourceSite {
    var isDouban: Bool {
        type == 3 && ["csp_newdoubanguard", "csp_douban", "csp_newdouban", "csp_doubanguard"].contains(api.lowercased())
    }
}

enum DoubanCatalog {
    static func request(_ parameters: [String: String]) throws -> URLRequest {
        let page = min(1000, max(1, Int(parameters["pg"] ?? "") ?? 1))
        var path = parameters["t"] == "tv" ? "subject_collection/tv_hot/items" : "subject_collection/movie_hot_gaia/items"
        var items = [URLQueryItem(name: "start", value: String((page - 1) * 20)), URLQueryItem(name: "count", value: "20")]
        if let id = parameters["ids"] {
            guard id.range(of: #"^(tv|movie):[0-9]+$"#, options: .regularExpression) != nil else { throw SourceError.invalidURL }
            path = id.replacingOccurrences(of: ":", with: "/")
            items = []
        } else if let word = parameters["wd"] {
            path = "search/movie"
            items.append(URLQueryItem(name: "q", value: word))
        }
        var components = URLComponents(string: "https://m.douban.com/rexxar/api/v2/" + path)
        if !items.isEmpty { components?.queryItems = items }
        guard let url = components?.url else { throw SourceError.invalidURL }
        var request = URLRequest(url: url, timeoutInterval: 15)
        request.setValue("https://m.douban.com/movie/", forHTTPHeaderField: "Referer")
        return request
    }

    static func trailer(_ address: String) -> URL? {
        guard let url = URL(string: address), url.scheme == "https", url.host?.lowercased().hasSuffix(".doubanio.com") == true,
              url.user == nil, url.password == nil, url.pathExtension == "mp4" else { return nil }
        return url
    }

    static func decode(_ data: Data, detail: String?) throws -> CatalogResponse {
        typealias Row = [String: Any]
        guard let root = try JSONSerialization.jsonObject(with: data) as? Row else { throw SourceError.invalidConfiguration("豆瓣未返回榜单") }
        let rows: [Row]
        if detail != nil { rows = [root] }
        else if let list = root["subject_collection_items"] as? [Row] ?? root["items"] as? [Row] { rows = list }
        else { throw SourceError.invalidConfiguration("豆瓣暂未返回可用数据") }
        let list: [[String: String]] = rows.compactMap { row in
            let item = row["target"] as? Row ?? row
            let type = row["target_type"] as? String ?? item["type"] as? String ?? "movie"
            let kind = detail?.hasPrefix("tv:") == true ? "tv" : type
            let id = item["id"] as? String ?? (item["id"] as? NSNumber)?.stringValue ?? ""
            guard ["movie", "tv"].contains(kind), !id.isEmpty, id.allSatisfy(\.isNumber), let title = item["title"] as? String else { return nil }
            let pic = (item["pic"] as? Row)?["large"] as? String ?? (item["cover"] as? Row)?["url"] as? String ?? item["cover_url"] as? String ?? ""
            let rating = (item["rating"] as? Row)?["value"] as? NSNumber
            let clips = (item["trailers"] as? [Row] ?? []).compactMap { $0["video_url"] as? String }.compactMap(trailer)
            let episodes = clips.enumerated().map { "预告片\($0.offset + 1)$\($0.element.absoluteString)" }
            func people(_ key: String) -> String {
                (item[key] as? [Row] ?? []).compactMap { $0["name"] as? String }.joined(separator: " / ")
            }
            var video = ["vod_id": kind + ":" + id, "vod_name": title, "vod_pic": pic,
                         "vod_content": item["intro"] as? String ?? "", "vod_year": item["year"] as? String ?? ""]
            video["vod_remarks"] = (rating?.doubleValue ?? 0) > 0 ? "豆瓣 \(rating?.stringValue ?? "")" : "暂无评分"
            video["vod_actor"] = people("actors")
            video["vod_director"] = people("directors")
            video["vod_play_from"] = "预告片"
            video["vod_play_url"] = episodes.joined(separator: "#")
            return video
        }
        let categories = [["type_id":"movie", "type_name":"热门电影"], ["type_id":"tv", "type_name":"热门剧集"]]
        let total = min(20000, max(0, root["total"] as? Int ?? list.count))
        let result: Row = ["class": categories, "list": list, "pagecount": (total + 19) / 20]
        return try JSONDecoder().decode(CatalogResponse.self, from: JSONSerialization.data(withJSONObject: result))
    }
}
