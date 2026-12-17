import XCTest
@testable import CatTVCore

final class PosterTests: XCTestCase {
    func testDoubanChartAndSearchArtwork() throws {
        let config = Data(#"{"sites":[{"key":"chart","type":3,"api":"csp_NewDouBanGuard","header":{"Authorization":"private","Referer":"https://example.invalid/"}}]}"#.utf8)
        let chart = try XCTUnwrap(SourceConfiguration.decode(config).sites.first)
        for address in ["https://img9.doubanio.com/view/cover.jpg", "https://qnmob3-sign.doubanio.com/photo.jpg?x=1&size=120"] {
            let request = try PosterRepository.makeRequest(address: address, site: chart)
            XCTAssertEqual(request.url?.absoluteString, address)
            XCTAssertEqual(request.value(forHTTPHeaderField: "Referer"), "https://m.douban.com/movie/")
            XCTAssertNil(request.value(forHTTPHeaderField: "Authorization"))
        }
        let unrelated = try PosterRepository.makeRequest(address: "https://notdoubanio.com/image.jpg", site: chart)
        XCTAssertNil(unrelated.value(forHTTPHeaderField: "Referer"))
    }
    private func site() throws -> SourceSite {
        try JSONDecoder().decode(SourceSite.self, from: Data(#"{"key":"s","name":"S","type":1,"api":"https://example.invalid/api/index","header":{"User-Agent":"Poster UA","Referer":"https://example.invalid/","Authorization":"Bearer test","Cookie":"session=test","Host":"wrong.invalid"}}"#.utf8))
    }
    func testRelativePosterKeepsExplicitOriginCredentials() throws {
        let request = try PosterRepository.makeRequest(address: " ../poster.png ", site: site())
        XCTAssertEqual(request.url?.absoluteString, "https://example.invalid/poster.png")
        XCTAssertEqual(request.value(forHTTPHeaderField: "User-Agent"), "Poster UA")
        XCTAssertEqual(request.value(forHTTPHeaderField: "Authorization"), "Bearer test")
        XCTAssertNil(request.value(forHTTPHeaderField: "Host"))
    }
    func testCDNAndPortChangesDoNotReceivePrivateHeaders() throws {
        for address in ["https://cdn.invalid/poster.png", "https://example.invalid:8443/poster.png", "http://example.invalid/poster.png"] {
            let request = try PosterRepository.makeRequest(address: address, site: site())
            XCTAssertNil(request.value(forHTTPHeaderField: "Authorization"))
            XCTAssertNil(request.value(forHTTPHeaderField: "Cookie"))
            XCTAssertEqual(request.value(forHTTPHeaderField: "Referer"), "https://example.invalid/")
        }
    }
    func testEmptyAndNonHTTPPosterAddressesAreRejected() throws {
        for address in ["", "  ", "file:///private/image.png", "data:image/png;base64,test"] {
            XCTAssertThrowsError(try PosterRepository.makeRequest(address: address, site: site()))
        }
    }
    func testRedirectDropsOriginCredentialsAndKeepsPublicHeaders() throws {
        var request = try PosterRepository.makeRequest(address: "https://example.invalid/poster.png", site: site())
        request.url = URL(string: "https://cdn.invalid/poster.png")
        let redirected = PosterRepository.redirectRequest(request, origin: URL(string: "https://example.invalid/poster.png"))
        XCTAssertNil(redirected.value(forHTTPHeaderField: "Authorization"))
        XCTAssertNil(redirected.value(forHTTPHeaderField: "Cookie"))
        XCTAssertEqual(redirected.value(forHTTPHeaderField: "User-Agent"), "Poster UA")
    }
}
