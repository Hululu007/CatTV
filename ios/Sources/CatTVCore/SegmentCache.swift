import Foundation

public enum SegmentCache {
    public static let store = URLCache(memoryCapacity: 4 * 1024 * 1024, diskCapacity: 256 * 1024 * 1024, directory: FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask)[0].appendingPathComponent("CatTVSegments"))
    public static func eligible(_ request: URLRequest) -> Bool {
        guard let url = request.url, ["ts", "m4s"].contains(url.pathExtension.lowercased()),
              url.query == nil, url.user == nil, url.password == nil, request.httpMethod == "GET" else { return false }
        return (request.allHTTPHeaderFields ?? [:]).keys.allSatisfy { ["accept-encoding", "user-agent"].contains($0.lowercased()) }
    }
    public static func accepts(_ response: HTTPURLResponse) -> Bool {
        guard response.statusCode == 200, response.value(forHTTPHeaderField: "Set-Cookie") == nil,
              let type = response.mimeType?.lowercased(), type.hasPrefix("video/") || type.hasPrefix("audio/") else { return false }
        let policy = response.value(forHTTPHeaderField: "Cache-Control")?.lowercased() ?? ""
        return !["no-store", "no-cache", "private"].contains(where: { policy.contains($0) })
    }
}

final class SegmentCachePolicy: NSObject, URLSessionDataDelegate {
    func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, willCacheResponse proposedResponse: CachedURLResponse, completionHandler: @escaping (CachedURLResponse?) -> Void) {
        guard let request = dataTask.originalRequest, SegmentCache.eligible(request),
              let response = proposedResponse.response as? HTTPURLResponse,
              request.url == response.url, SegmentCache.accepts(response) else { completionHandler(nil); return }
        completionHandler(proposedResponse)
    }
}
