import SwiftUI
import AVKit
import CatTVCore

struct ExpandedPlayer: View {
    @EnvironmentObject private var playback: PlaybackModel
    @Environment(\.dismiss) private var dismiss
    @State private var controls = true
    @GestureState private var holding = false
    @State private var locked = false
    @State private var settings = false
    @State private var episodes = false
    @State private var preview: Double?
    @State private var dragOrigin: Double?
    @State private var interaction = UUID()

    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            PlayerHost(player: playback.player, subtitles: playback.subtitleCues,
                       subtitleOffset: playback.subtitleOffset, videoGravity: playback.screenScale.gravity,
                       systemControls: false)
                .ignoresSafeArea().allowsHitTesting(false)
            GeometryReader { geometry in
                Color.clear.contentShape(Rectangle())
                    .onTapGesture(count: 2) {
                        if !locked { playback.toggle(); reveal() }
                    }
                    .onTapGesture { if controls { controls = false } else { reveal() } }
                    .gesture(seekGesture(width: geometry.size.width))
                    .simultaneousGesture(LongPressGesture(minimumDuration: 0.45, maximumDistance: 12)
                        .sequenced(before: DragGesture(minimumDistance: 0))
                        .updating($holding) { phase, state, _ in
                            if case .second(true, _) = phase { state = true }
                        })
            }
            if holding && !locked && playback.isPlaying {
                Text(String(format: "%g×", Double(max(2, playback.selectedSpeed))))
                    .padding().background(.black.opacity(0.65), in: Capsule())
            }
            if playback.resolving { ProgressView().tint(.white) }
            if let preview {
                Text(clock(preview)).monospacedDigit().padding().background(.black.opacity(0.65), in: Capsule())
            }
            if controls {
                if locked {
                    Button { locked = false; reveal() } label: { Image(systemName: "lock.fill").padding() }
                        .accessibilityLabel("解锁").frame(maxWidth: .infinity, alignment: .leading)
                } else {
                    bars
                }
            }
        }
        .foregroundStyle(.white).buttonStyle(.plain)
        .statusBarHidden(!controls)
        .sheet(isPresented: $settings) { MediaTracksView().foregroundStyle(.primary) }
        .sheet(isPresented: $episodes) { EpisodeChooser().foregroundStyle(.primary) }
        .onChange(of: holding) { active in
            playback.setTemporarySpeed(active && !locked)
        }
        .onDisappear { playback.setTemporarySpeed(false) }
        .onChange(of: playback.activeLineID) { if $0 == nil { dismiss() } }
        .onChange(of: playback.isPlaying) { _ in reveal() }
        .onChange(of: episodes) { _ in reveal() }
        .onChange(of: settings) { _ in reveal() }
        .task(id: interaction) {
            guard playback.isPlaying, !episodes, !settings else { return }
            do { try await Task.sleep(nanoseconds: 4_000_000_000) } catch { return }
            if preview == nil { controls = false }
        }
    }

    private func reveal() { controls = true; interaction = UUID() }

    private func seekGesture(width: CGFloat) -> some Gesture {
        DragGesture(minimumDistance: 16)
            .onChanged { gesture in
                guard !locked, !holding, playback.durationSeconds > 0,
                      abs(gesture.translation.width) > abs(gesture.translation.height) else { return }
                let origin = dragOrigin ?? playback.elapsedSeconds
                dragOrigin = origin
                let delta = Double(gesture.translation.width / max(1, width)) * min(180, playback.durationSeconds)
                preview = min(playback.durationSeconds, max(0, origin + delta))
            }
            .onEnded { _ in
                if let preview { playback.seek(seconds: preview); reveal() }
                dragOrigin = nil
                preview = nil
            }
    }

    private var bars: some View {
        VStack(spacing: 0) {
            HStack {
                icon("chevron.left", "退出全屏") { dismiss() }
                Text(playback.title + "  " + playback.episodeName).lineLimit(1)
                    .accessibilityIdentifier("expanded-title")
                Spacer()
                icon("lock.open", "锁定") { locked = true }
            }.padding(.horizontal, 8).background(.black.opacity(0.45))
            Spacer()
            VStack(spacing: 2) {
                HStack {
                    Text(clock(preview ?? playback.elapsedSeconds))
                    Slider(value: Binding(get: { preview ?? min(playback.elapsedSeconds, playback.durationSeconds) },
                                          set: { preview = $0 }),
                           in: 0...max(1, playback.durationSeconds)) { editing in
                        if !editing, let preview {
                            playback.seek(seconds: preview)
                            self.preview = nil
                            reveal()
                        }
                    }.disabled(playback.durationSeconds <= 0).accessibilityLabel("播放进度")
                    Text(clock(playback.durationSeconds))
                }.font(.caption.monospacedDigit()).padding(.horizontal, 12)
                HStack(spacing: 0) {
                    icon("gobackward.10", "快退十秒") { playback.seek(seconds: playback.elapsedSeconds - 10) }
                    icon(playback.isPlaying ? "pause.fill" : "play.fill", playback.isPlaying ? "暂停" : "播放") { playback.toggle() }
                    icon("goforward.10", "快进十秒") { playback.seek(seconds: playback.elapsedSeconds + 10) }
                    icon("forward.end.fill", "下一集") { playback.advance(1) }
                    Spacer(minLength: 0)
                    icon("rectangle.stack", "全屏选集") { episodes = true }
                    Menu {
                        ForEach(PlaybackModel.speeds, id: \.self) { rate in
                            Button(String(format: "%g×", Double(rate))) { playback.selectSpeed(rate); reveal() }
                        }
                    } label: {
                        Text(String(format: "%g×", Double(playback.selectedSpeed))).frame(minWidth: 44, minHeight: 44)
                    }
                    icon("slider.horizontal.3", "播放参数") { settings = true }
                }
            }.padding(.vertical, 6).background(.black.opacity(0.55))
        }
    }

    private func icon(_ symbol: String, _ label: String, action: @escaping () -> Void) -> some View {
        Button { reveal(); action() } label: {
            Image(systemName: symbol).frame(width: 44, height: 44).contentShape(Rectangle())
        }.accessibilityLabel(label)
    }

    private func clock(_ value: Double) -> String {
        let seconds = Int(max(0, value))
        return String(format: "%02d:%02d:%02d", seconds / 3600, seconds / 60 % 60, seconds % 60)
    }
}

private struct EpisodeChooser: View {
    @EnvironmentObject private var playback: PlaybackModel
    @Environment(\.dismiss) private var dismiss
    @State private var selected: Int?
    var body: some View {
        NavigationStack {
            let lines = playback.playbackLines
            let current = selected ?? playback.activeLineID
            ScrollView {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack {
                        ForEach(lines) { line in
                            Button(line.name) { selected = line.id }
                                .buttonStyle(CatalogChipStyle(selected: current == line.id))
                                .accessibilityIdentifier("expanded-line-\(line.id)")
                        }
                    }
                }
                if let line = lines.first(where: { $0.id == current }) {
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 85))]) {
                        ForEach(line.episodes) { episode in
                            Button(episode.name) {
                                playback.choose(line: line, episode: episode)
                                dismiss()
                            }.buttonStyle(CatalogChipStyle(selected: playback.activeLineID == line.id && playback.activeEpisodeID == episode.id))
                                .accessibilityIdentifier("expanded-episode-\(episode.id)")
                        }
                    }
                }
            }.padding().navigationTitle("选集").navigationBarTitleDisplayMode(.inline)
                .toolbar { Button("关闭") { dismiss() } }
        }
    }
}
