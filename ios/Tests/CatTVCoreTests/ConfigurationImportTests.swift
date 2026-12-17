import XCTest
import CatTVCore

final class ConfigurationImportTests: XCTestCase {
    private let base = URL(string: "https://example.invalid/sub/index.json")!
    func testStaticMediaFallback() {
        XCTAssertEqual(StaticMedia.source(in: #"<video muted src="clip.mp4?a=1&amp;b=2"></video>"#, page: base)?.absoluteString, "https://example.invalid/sub/clip.mp4?a=1&b=2")
        XCTAssertNil(StaticMedia.source(in: #"<video src="https://other.invalid/a.mp4">"#, page: base))
        XCTAssertNil(StaticMedia.source(in: #"<video data-src="clip.mp4">"#, page: base))
    }
    func testEditorURLInEitherField() throws {
        for pair in [(base.absoluteString, ""), ("", base.absoluteString)] {
            let input = try ConfigurationImport.editorInput(name: "", origin: pair.0, text: pair.1)
            XCTAssertEqual(input.url, base)
            XCTAssertNil(input.inline)
            XCTAssertEqual(input.name, "example.invalid")
        }
        XCTAssertThrowsError(try ConfigurationImport.editorInput(name: "test", origin: "", text: " "))
        XCTAssertNotNil(try ConfigurationImport.editorInput(name: "", origin: base.absoluteString, text: "{}").inline)
    }
    func testChoicesAndDirectImports() throws {
        let input = #"{"urls":[{"name":"A","url":"one.json"},"one.json","file:///etc/test"]}"#
        let result = try ConfigurationImport.prepare(Data(input.utf8), origin: base)
        XCTAssertEqual(result.choices.map(\.url.absoluteString), ["https://example.invalid/sub/one.json"])
        XCTAssertEqual(try ConfigurationImport.address(" \u{FEFF}" + base.absoluteString + "\n"), base)
        for (text, type) in [("<rss><list></list></rss>", 0), (#"{"class":[],"list":[]}"#, 1)] {
            let data = try ConfigurationImport.prepare(Data(text.utf8), origin: base).data
            let site = try XCTUnwrap(SourceConfiguration.decode(data).sites.first)
            XCTAssertEqual(site.type, type)
            XCTAssertEqual(site.api, base.absoluteString)
        }
        XCTAssertThrowsError(try ConfigurationImport.prepare(Data("<html>login</html>".utf8), origin: base))
    }
    func testMixedSourcesAndEncoding() throws {
        let json = #"{sites:[null,{name:"missing"},{key:"p",type:3,api:"csp_A"},{key:"ok",type:" 1 ",api:"./api"},],parses:[{}]}"#
        for data in [Data(json.utf8), Data(json.utf8).base64EncodedData()] {
            let result = try ConfigurationImport.prepare(data, origin: base)
            let config = try SourceConfiguration.decode(result.data, baseURL: base)
            XCTAssertEqual(config.sites.count, 2)
            XCTAssertEqual(config.sites.filter(\.canLoadCatalog).map(\.key), ["ok"])
        }
    }
}
