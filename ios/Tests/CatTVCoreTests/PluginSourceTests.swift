import XCTest
import CatTVCore

final class PluginSourceTests: XCTestCase {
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
