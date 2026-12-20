import SwiftUI
import AVFoundation

struct QuranView: View {
    @State private var surahs: [Surah] = []
    @State private var search = ""

    private let green = Color(red: 0.08, green: 0.49, blue: 0.37)

    var filtered: [Surah] {
        guard !search.isEmpty else { return surahs }
        return surahs.filter { $0.nameAr.contains(search) || $0.nameTranslit.localizedCaseInsensitiveContains(search) || "\($0.number)" == search }
    }

    var body: some View {
        NavigationStack {
            List(filtered) { surah in
                NavigationLink(destination: SurahReaderView(surah: surah, allSurahs: surahs)) {
                    HStack(spacing: 14) {
                        Text("\(surah.number)").font(.system(size: 14, weight: .bold)).foregroundColor(green)
                            .frame(width: 36, height: 36).background(Circle().stroke(green, lineWidth: 1.5))
                        VStack(alignment: .leading, spacing: 2) {
                            Text(surah.nameAr).font(.system(size: 18, weight: .bold, design: .serif))
                            Text("\(surah.nameTranslit) · \(surah.ayahs) آيات").font(.caption).foregroundColor(.secondary)
                        }
                        Spacer()
                        Text(surah.type == "meccan" ? "مكية" : "مدنية").font(.caption2).foregroundColor(.secondary)
                    }.padding(.vertical, 4)
                }
            }
            .listStyle(.plain)
            .searchable(text: $search, prompt: "ابحث عن سورة")
            .navigationTitle("القرآن الكريم")
            .task { await loadSurahs() }
        }
    }

    private func loadSurahs() async {
        do { let res: SurahsResponse = try await APIClient.shared.get("/quran/surahs"); surahs = res.surahs } catch {}
    }
}

@MainActor
final class QuranAudioPlayer: ObservableObject {
    @Published var currentAyah = 0
    @Published var isPlaying = false

    private var playerA = AVPlayer()
    private var playerB = AVPlayer()
    private var useB = false
    private var cur: AVPlayer { useB ? playerB : playerA }
    private var idle: AVPlayer { useB ? playerA : playerB }
    private var surahs: [Surah] = []
    private var surahNumber = 1
    private var totalAyahs = 0
    private var reciter = Reciter.all[0]
    private var endObserver: Any?
    private var timeObserver: Any?
    private var nextReady = false

    func configure(surahs: [Surah], surah: Int, ayahs: Int, reciter: Reciter) {
        self.surahs = surahs; self.surahNumber = surah; self.totalAyahs = ayahs; self.reciter = reciter
        try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default)
        try? AVAudioSession.sharedInstance().setActive(true)
    }

    func play(ayah: Int) {
        currentAyah = ayah; isPlaying = true
        let urls = reciter.audioURLs(surahs: surahs, surah: surahNumber, ayah: ayah)
        guard let url = urls.first else { return }
        clearObservers()
        idle.pause(); idle.replaceCurrentItem(with: nil)
        nextReady = false
        let item = AVPlayerItem(url: url)
        cur.replaceCurrentItem(with: item)
        endObserver = NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: item, queue: .main) { [weak self] _ in
            Task { @MainActor in self?.onFinish() }
        }
        timeObserver = cur.addPeriodicTimeObserver(forInterval: CMTime(value: 1, timescale: 10), queue: .main) { [weak self] _ in
            Task { @MainActor in self?.checkEarlyAdvance() }
        }
        cur.play()
        preloadNext()
    }

    private func preloadNext() {
        let next = currentAyah + 1
        guard next <= totalAyahs else { return }
        let urls = reciter.audioURLs(surahs: surahs, surah: surahNumber, ayah: next)
        guard let url = urls.first else { return }
        let item = AVPlayerItem(url: url)
        idle.replaceCurrentItem(with: item)
        idle.pause()
        nextReady = true
    }

    private func checkEarlyAdvance() {
        guard let item = cur.currentItem, item.duration.seconds > 0 else { return }
        let remaining = item.duration.seconds - cur.currentTime().seconds
        if remaining < 0.08 && nextReady && currentAyah < totalAyahs {
            advanceToNext()
        }
    }

    private func advanceToNext() {
        clearObservers()
        nextReady = false
        cur.pause()
        useB.toggle()
        currentAyah += 1
        if let item = cur.currentItem {
            endObserver = NotificationCenter.default.addObserver(forName: .AVPlayerItemDidPlayToEndTime, object: item, queue: .main) { [weak self] _ in
                Task { @MainActor in self?.onFinish() }
            }
        }
        timeObserver = cur.addPeriodicTimeObserver(forInterval: CMTime(value: 1, timescale: 10), queue: .main) { [weak self] _ in
            Task { @MainActor in self?.checkEarlyAdvance() }
        }
        cur.seek(to: .zero)
        cur.play()
        preloadNext()
    }

    func toggle() {
        if isPlaying { cur.pause(); isPlaying = false }
        else if currentAyah > 0 { cur.play(); isPlaying = true }
        else { play(ayah: 1) }
    }

    func stop() {
        clearObservers()
        cur.pause(); idle.pause()
        cur.replaceCurrentItem(with: nil); idle.replaceCurrentItem(with: nil)
        isPlaying = false; currentAyah = 0; nextReady = false
    }

    private func onFinish() {
        if currentAyah < totalAyahs { advanceToNext() } else { isPlaying = false; currentAyah = 0 }
    }

    func changeReciter(_ r: Reciter) { reciter = r; if isPlaying { play(ayah: currentAyah) } }

    private func clearObservers() {
        if let endObserver { NotificationCenter.default.removeObserver(endObserver) }; endObserver = nil
        if let timeObserver { cur.removeTimeObserver(timeObserver) }; timeObserver = nil
    }

    deinit { if let endObserver { NotificationCenter.default.removeObserver(endObserver) } }
}

struct SurahReaderView: View {
    let surah: Surah
    let allSurahs: [Surah]

    @StateObject private var audio = QuranAudioPlayer()
    @State private var ayahs: [String] = []
    @State private var selectedReciter = Reciter.all[0]
    @State private var showReciterPicker = false

    private let green = Color(red: 0.08, green: 0.49, blue: 0.37)

    private func arabicDigits(_ n: Int) -> String {
        let d = Array("٠١٢٣٤٥٦٧٨٩"); return String("\(n)".map { c in c.wholeNumberValue.map { d[$0] } ?? c })
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(spacing: 0) {
                    if surah.number != 1 && surah.number != 9 {
                        Text("بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ").font(.system(size: 24, design: .serif)).multilineTextAlignment(.center).padding()
                    }
                    ForEach(ayahs.indices, id: \.self) { i in
                        let num = i + 1; let isCurrent = audio.currentAyah == num
                        Button { audio.play(ayah: num) } label: {
                            Text(ayahs[i] + " ﴿\(arabicDigits(num))﴾")
                                .font(.system(size: 24, design: .serif)).multilineTextAlignment(.trailing)
                                .frame(maxWidth: .infinity, alignment: .trailing)
                                .padding(.horizontal).padding(.vertical, 8)
                                .background(isCurrent ? green.opacity(0.12) : Color.clear).cornerRadius(8)
                        }.buttonStyle(.plain).id(num)
                    }
                }.padding(.bottom, 80)
            }
            .onChange(of: audio.currentAyah) { _, ayah in
                if ayah > 0 { withAnimation { proxy.scrollTo(ayah, anchor: .center) } }
            }
        }
        .safeAreaInset(edge: .bottom) { playerBar }
        .navigationTitle(surah.nameAr).navigationBarTitleDisplayMode(.inline)
        .sheet(isPresented: $showReciterPicker) { reciterSheet }
        .task { audio.configure(surahs: allSurahs, surah: surah.number, ayahs: surah.ayahs, reciter: selectedReciter); await loadText() }
    }

    private var playerBar: some View {
        HStack(spacing: 16) {
            Button(action: { audio.toggle() }) {
                Image(systemName: audio.isPlaying ? "pause.circle.fill" : "play.circle.fill").font(.system(size: 40)).foregroundColor(green)
            }
            VStack(alignment: .leading, spacing: 2) {
                Text(surah.nameAr).font(.subheadline.bold())
                if audio.currentAyah > 0 { Text("الآية \(arabicDigits(audio.currentAyah))").font(.caption).foregroundColor(.secondary) }
            }
            Spacer()
            Button { showReciterPicker = true } label: { Image(systemName: "person.wave.2").foregroundColor(green) }
            Button { audio.stop() } label: { Image(systemName: "stop.circle").font(.title2).foregroundColor(.secondary) }
        }.padding(.horizontal).padding(.vertical, 10).background(.ultraThinMaterial)
    }

    private var reciterSheet: some View {
        NavigationStack {
            List(Reciter.all) { r in
                Button { selectedReciter = r; audio.changeReciter(r); showReciterPicker = false } label: {
                    HStack {
                        VStack(alignment: .leading) { Text(r.ar); Text(r.en).font(.caption).foregroundColor(.secondary) }
                        Spacer()
                        if r.id == selectedReciter.id { Image(systemName: "checkmark").foregroundColor(green) }
                    }
                }.buttonStyle(.plain)
            }
            .navigationTitle("اختر القارئ").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button("إغلاق") { showReciterPicker = false } } }
        }
    }

    private func loadText() async {
        guard let url = URL(string: "https://tilawaspace.com/quran/\(surah.number).json") else { return }
        do {
            let (data, _) = try await URLSession.shared.data(from: url)
            let text = try JSONDecoder().decode(SurahTextData.self, from: data)
            ayahs = text.ayahs
        } catch {}
    }
}
