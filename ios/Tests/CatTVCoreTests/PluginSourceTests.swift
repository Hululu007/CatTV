import XCTest
@testable import CatTVCore

final class PluginSourceTests: XCTestCase {
    func testHomePagingAndMixedCharts() throws {
        let parameters = try CatalogQuery(page: 2).parameters(type: 3)
        XCTAssertEqual(parameters["pg"], "2")
        XCTAssertNil(parameters["ac"])
        let urls = try DoubanCatalog.charts.map { chart in
            try XCTUnwrap(DoubanCatalog.request(["t": chart.0, "pg": "2"]).url)
        }
        XCTAssertEqual(Set(urls).count, 16)
        XCTAssertTrue(urls.allSatisfy { $0.query?.contains("start=20&count=20") == true })
        let a = Data(#"{"total":100,"subject_collection_items":[{"id":"1","title":"A"},{"id":"2","title":"B"}]}"#.utf8)
        let b = Data(#"{"total":30,"subject_collection_items":[{"id":"3","title":"C","type":"tv"},{"id":"2","title":"B"}]}"#.utf8)
        let pages = try [a, b].map { try DoubanCatalog.decode($0, detail: nil) }
        let home = try DoubanCatalog.merge(pages, page: 2)
        XCTAssertEqual(home.videos.map(\.name), ["A", "C", "B"])
        XCTAssertEqual(home.categories.count, 16)
        XCTAssertEqual(home.pageCount, 5)
        XCTAssertEqual(home.page, 2)
        XCTAssertThrowsError(try DoubanCatalog.merge([], page: 1))
    }

    func testBiliCategoriesAndOfficialPlayer() throws {
        let data = Data(#"{"class":[{"type_id":"word","type_name":"category"}]}"#.utf8)
        let categories = try BiliCatalog.categories(data)
        let result = Data(#"{"code":0,"data":{"numPages":2,"result":[{"bvid":"BV1234567890","title":"<em>Title</em>","pic":"//example.invalid/img"}]}}"#.utf8)
        let page = try BiliCatalog.decode(result, categories: categories)
        XCTAssertEqual(page.categories.first?.id, "word")
        XCTAssertEqual(page.videos.first?.name, "Title")
        XCTAssertEqual(BiliCatalog.player("BV1234567890")?.host, "player.bilibili.com")
        XCTAssertNil(BiliCatalog.player("BV1234567890&other"))
        XCTAssertThrowsError(try BiliCatalog.decode(Data(#"{"code":-1}"#.utf8), categories: []))
    }
    func testChartIsNotCountedAsFullPlayback() throws {
        var sites: [[String: Any]] = (0..<90).map { ["key": String($0), "type": "3", "api": $0 < 2 ? "csp_NewDouBanGuard" : "csp_Other"] }
        for key in 90..<97 {
            sites.append(["key": String(key), "type": 3, "api": "csp_BiliGuard", "ext": ["json": "https://example.invalid/file"]])
        }
        let config = try SourceConfiguration.decode(JSONSerialization.data(withJSONObject: ["sites": sites]))
        XCTAssertTrue(config.sites.filter(\.canLoadCatalog).isEmpty)
        XCTAssertEqual(config.sites.filter(\.isDouban).count, 2)
        XCTAssertEqual(config.sites.filter(\.nativePlugin).count, 9)
        let list = Data(#"{"subject_collection_items":[{"id":"22","title":"Test","type":"tv","pic":{"large":"poster"}}],"total":21}"#.utf8)
        let page = try DoubanCatalog.decode(list, detail: nil)
        XCTAssertEqual(page.videos.first?.id, "tv:22")
        XCTAssertEqual(page.pageCount, 2)
        XCTAssertEqual(try DoubanCatalog.request(["ids":"tv:22"]).url?.lastPathComponent, "22")
        XCTAssertThrowsError(try DoubanCatalog.request(["ids":"movie:../invalid"]))
        let data = Data(#"{"id":"22","title":"Test","trailers":[{"video_url":"https://vt1.doubanio.com/test.mp4"},{"video_url":"https://invalid.example/a.mp4"}]}"#.utf8)
        let detail = try DoubanCatalog.decode(data, detail: "tv:22")
        XCTAssertEqual(detail.videos.first?.lines.first?.episodes.count, 1)
    }
    func testAutomaticChecksStayOnOriginalServer() throws {
        let data = Data(#"""
        {"sites":[
            {"key":"a","api":"csp_Test","type":3,"ext":"./config.json"},
            {"key":"b","api":"csp_Test","type":3,"ext":"./config.json"},
            {"key":"c","api":"csp_Test","type":3,"ext":"https://other.invalid/config.json"},
            {"key":"d","api":"csp_Test","type":3,"ext":"http://example.invalid/config.json"},
            {"key":"e","api":"csp_Test","type":3,"ext":"https://example.invalid:123/api"},
            {"key":"f","api":"./loader.js","type":3,"ext":"./api"}
        ]}
        """#.utf8)
        let base = try XCTUnwrap(URL(string: "https://example.invalid/sub/source.json"))
        let checks = try SourceConfiguration.decode(data).automaticChecks(origin: base)
        XCTAssertEqual(checks.map { $0.url.path }, ["/sub/config.json", "/sub/api"])
    }
    func testNativeRoutesInTypeThreeConfigurations() throws {
        let data = Data(#"""
        {"sites":[
            {"key":"a","api":"csp_Example","type":3,"ext":{"api":"./api.php/provide/vod/"},"header":{"Authorization":"private"}},
            {"key":"b","api":"https://example.invalid/api.php/provide/vod/at/xml","type":"3"},
            {"key":"c","api":"csp_Example","type":3,"ext":"{\"url\":\"https://example.invalid/api.php/provide/vod?at=xml\"}"}
        ]}
        """#.utf8)
        let base = try XCTUnwrap(URL(string: "https://example.invalid/sub/list.json"))
        let document = try ConfigurationDocument(name: "test", origin: base, data: data)
        let sources = try document.configuration().sites
        XCTAssertEqual(sources.map(\.type), [1, 0, 0])
        XCTAssertEqual(sources[0].api, "https://example.invalid/sub/api.php/provide/vod/")
        XCTAssertTrue(sources[0].headers.isEmpty)
        XCTAssertEqual(document.data, data)
    }

    func testUnsupportedPluginsRemainDistinct() throws {
        let data = Data(#"""
        {"sites":[
            {"key":"a","api":"csp_Test","type":3,"ext":"https://example.invalid/rules.json?token=SECRET"},
            {"key":"b","api":"./script.js?key=SECRET","type":3},
            {"key":"c","api":"https://example.invalid/loader.py","type":3,"ext":"file:///data"},
            {"key":"d","api":"csp_Example","type":3,"ext":"https://example.invalid/?url=/api.php/provide/vod/"}
        ]}
        """#.utf8)
        let sites = try SourceConfiguration.decode(data).sites
        XCTAssertEqual(sites.map(\.type), [3, 3, 3, 3])
        XCTAssertEqual(sites[1].pluginKind, "JavaScript 脚本")
        XCTAssertEqual(sites[2].pluginKind, "Python 脚本")
        XCTAssertFalse(sites[0].pluginDiagnostic.contains("SECRET"))
        XCTAssertFalse(sites[0].pluginDiagnostic.contains("example.invalid"))
        XCTAssertEqual(sites[0].endpointCandidates(baseURL: nil).count, 1)
        XCTAssertTrue(sites[2].endpointCandidates(baseURL: nil).isEmpty)
    }
}
