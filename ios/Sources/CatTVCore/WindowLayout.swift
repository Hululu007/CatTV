public struct WindowLayout {
    public let tablet: Bool
    public let split: Bool
    public let columns: Int
    public let inset: Double
    public let navigationWidth: Double?

    public init(width: Double, height: Double, mode: String = "auto", posters: Int = 0) {
        tablet = mode == "tablet" || (mode != "phone" && width >= 600 && height >= 520)
        split = tablet && width >= 800 && height >= 440 && width > height
        inset = split ? min(60, max(24, width * 0.03)) : 16
        let available = max(1, width - 2 * inset + 12)
        let automatic = split ? min(8, max(5, Int(available / 178))) : max(1, Int(available / 132))
        columns = (2...6).contains(posters) ? posters : (tablet ? automatic : 3)
        navigationWidth = tablet && width >= 600 ? min(560, max(360, width * 0.4)) : nil
    }
}
