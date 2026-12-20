import SwiftUI

struct KidsView: View {
    @State private var stories: [KidsStory] = []
    @State private var unlocked = false

    private let kidGreen = Color(red: 0.2, green: 0.75, blue: 0.5)
    private let kidYellow = Color(red: 1, green: 0.85, blue: 0.3)

    var body: some View {
        NavigationStack {
            if !unlocked {
                VStack(spacing: 24) {
                    Image(systemName: "figure.and.child.holdinghands").font(.system(size: 60)).foregroundColor(kidGreen).padding(.top, 60)
                    Text("وضع الأطفال").font(.title.bold()).foregroundColor(kidGreen)
                    Text("Kids Mode").font(.title3).foregroundColor(.secondary)
                    Button { unlocked = true } label: {
                        Text("ابدأ · Start").font(.headline).foregroundColor(.white)
                            .frame(maxWidth: .infinity).padding(.vertical, 16).background(kidGreen).cornerRadius(16)
                    }.padding(.horizontal, 40)
                    Spacer()
                }
            } else {
                ScrollView {
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 16) {
                        ForEach(stories) { story in
                            NavigationLink(destination: StoryReaderView(story: story)) {
                                VStack(spacing: 8) {
                                    if let cover = story.cover, let url = URL(string: cover) {
                                        AsyncImage(url: url) { p in
                                            if let img = p.image { img.resizable().scaledToFill() }
                                            else { RoundedRectangle(cornerRadius: 12).fill(kidYellow.opacity(0.3)).frame(height: 140) }
                                        }.frame(height: 140).clipShape(RoundedRectangle(cornerRadius: 12))
                                    } else {
                                        RoundedRectangle(cornerRadius: 12).fill(kidYellow.opacity(0.3))
                                            .frame(height: 140).overlay(Image(systemName: "book.fill").font(.largeTitle).foregroundColor(kidGreen))
                                    }
                                    Text(story.title).font(.subheadline.bold()).lineLimit(2).multilineTextAlignment(.center)
                                }
                            }.buttonStyle(.plain)
                        }
                    }.padding()
                }
                .navigationTitle("قصص الأطفال")
                .toolbar { ToolbarItem(placement: .topBarTrailing) { Button { unlocked = false } label: { Image(systemName: "xmark.circle").foregroundColor(.secondary) } } }
                .task { await loadStories() }
            }
        }
    }

    private func loadStories() async {
        do { let res: KidsStoriesResponse = try await APIClient.shared.get("/kids/stories"); stories = res.stories } catch {}
    }
}

struct StoryReaderView: View {
    let story: KidsStory
    @State private var currentPage = 0

    var body: some View {
        TabView(selection: $currentPage) {
            ForEach((story.pages ?? []).indices, id: \.self) { i in
                ScrollView {
                    VStack(spacing: 16) {
                        if let img = story.pages?[i].image, let url = URL(string: img) {
                            AsyncImage(url: url) { p in
                                if let img = p.image { img.resizable().scaledToFit() } else { Rectangle().fill(Color(.systemGray5)).frame(height: 250) }
                            }.frame(maxHeight: 300).clipShape(RoundedRectangle(cornerRadius: 12))
                        }
                        Text(story.pages?[i].text ?? "").font(.system(size: 20, design: .serif)).multilineTextAlignment(.center).padding(.horizontal)
                    }.padding(.vertical)
                }.tag(i)
            }
        }
        .tabViewStyle(.page(indexDisplayMode: .always))
        .navigationTitle(story.title).navigationBarTitleDisplayMode(.inline)
    }
}
