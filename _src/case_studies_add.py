# Generates case-study pages (hard problems 1-4 + Kubernetes series) in the existing template.
import json, re, html, os
ROOT=os.path.expanduser("~/Development/namlabs-site"); K=os.path.expanduser("~/Development/videos/k8s")
tpl=open(ROOT+"/case-studies/cache/index.html").read()
STYLE=re.search(r"<style>.*?</style>",tpl).group(0)
e=lambda s: html.escape(s)
def page(slug,title,desc,intro,nt,nums,honest,ex):
    u="https://namlabs.dev/case-studies/%s/"%slug
    h='<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>%s</title><meta name="description" content="%s"><link rel="canonical" href="%s"><meta property="og:title" content="%s"><meta property="og:description" content="%s"><meta property="og:url" content="%s"><meta property="og:image" content="https://namlabs.dev/og-image.png"><link rel="icon" href="/favicon.ico"><meta name="theme-color" content="#0a0a0f">%s</head><body><main><nav><a href="/">namlabs.dev</a> › <a href="/case-studies/">Case studies</a></nav><h1>%s</h1><p class="tag">Case study · số đo thật · namlabs</p><p>%s</p>\n<h2>%s</h2><ul>%s</ul>\n\n<h2>Cần nói thật</h2><div class="box warn">%s</div>\n<h2>Bài tập</h2><div class="box">%s</div>\n<h2>Video</h2><p>Video hướng dẫn đang chuẩn bị, sẽ có ở kênh <a href="https://www.youtube.com/@namlabsdev">namlabs</a>.</p></main></body></html>'%(
      e(title),e(desc),u,e(title),e(desc),u,STYLE,e(title),e(intro),e(nt),"".join("<li>%s</li>"%e(x) for x in nums),e(honest),e(ex))
    os.makedirs("%s/case-studies/%s"%(ROOT,slug),exist_ok=True)
    open("%s/case-studies/%s/index.html"%(ROOT,slug),"w").write(h)
    return slug,title,desc
out=[]
# --- hard problems 1-4 (numbers from the demo runs quoted in the video scripts) ---
out.append(page("likes","Một triệu người thả tim cùng lúc: đếm trong Redis, gom phiếu rồi mới ghi sổ",
 "Một triệu người bấm thả tim trong một giây thì máy chủ ra sao? Mình cho nó chậm thật, rồi sửa từng bước.",
 "Một triệu người bấm thả tim trong một giây thì máy chủ ra sao? Mình làm bản ngây thơ (mỗi lượt ghi một dòng và cộng một vào số đếm), đo xem nó nghẽn ở đâu, rồi chuyển đếm sang Redis và gom phiếu ở từng máy chủ trước khi ghi sổ.",
 "Số đo thật (200 kết nối cùng lúc, 1 nhân CPU, cơ sở dữ liệu + Redis trong Docker)",
 ["Bản ngây thơ (ghi 1 dòng + cộng 1 vào số đếm bài viết): khoảng 420 lượt mỗi giây, 1% lượt chậm nhất chờ hơn nửa giây vì mọi người tranh cùng một dòng","Đếm trong Redis: hơn 52.000 lượt mỗi giây, nhanh hơn bản đầu hơn 120 lần","Trần của Redis khi mọi lượt chen vào cùng một khoá: khoảng 290.000 lệnh mỗi giây (đo riêng Redis, không qua máy chủ web)","Gom phiếu mỗi giây rồi nộp một lần: vẫn hơn 52.000 lượt mỗi giây, nhưng Redis chỉ nhận 120 lệnh thay vì hơn 1 triệu, cơ sở dữ liệu nhận 108 câu ghi thay vì mỗi người một câu","Sổ gốc có đủ hơn 525.000 lượt thả tim, khớp tuyệt đối với bảng điểm, không mất lượt nào"],
 "Máy mình không chạy nổi một triệu người thật: đo với 200 kết nối trên 1 nhân CPU, hệ thống thật chia ra nhiều máy. Phần chia bảng điểm thành nhiều quầy cho bài viết cực nóng mình chỉ giải thích, chưa đo.",
 "Thêm chức năng bỏ tim và nghĩ xem bộ đếm phải xử lý thế nào. Viết đáp án ở bình luận."))
out.append(page("newsfeed","Bảng tin kiểu Facebook: kéo khi đọc hay đẩy khi đăng bài?",
 "Bảng tin hiện ra gần như tức thì dù hàng trăm triệu người đăng bài. Mình đo kéo khi đọc, đẩy khi ghi và bản kết hợp.",
 "Bạn mở ứng dụng và bảng tin hiện ngay. Mình dựng thử bảng tin bằng cách đơn giản nhất (kéo khi đọc: nối bảng theo dõi và bảng bài viết rồi sắp theo thời gian), cho nó chậm thật, rồi đảo ngược: làm việc nặng lúc đăng bài (đẩy khi ghi) và xử lý riêng người nổi tiếng.",
 "Số đo thật (3.000 người dùng, mỗi người theo dõi 200 người, 90.000 bài, 50 người đọc cùng lúc)",
 ["Kéo khi đọc (SQL): 1 người đọc mất gần 4 ms; 50 người cùng lúc mỗi lượt 51 ms, chậm nhất 117 ms, cả hệ thống chỉ phục vụ 919 lượt mỗi giây","Đẩy khi ghi (hộp thư bảng tin là danh sách trong Redis): 74.600 lượt mỗi giây, mỗi lượt khoảng nửa mili giây, chậm nhất gần 2 ms, nhanh hơn khoảng 80 lần","Cái giá: mỗi bài ghi vào hộp thư 200 người theo dõi; nạp 90.000 bài = 18 triệu lần ghi, mất 39 giây","Người nổi tiếng 10 triệu người theo dõi: đo 200.000 lần ghi mất nửa giây, suy ra khoảng 25 giây cho một bài","Bản kết hợp (người bình thường đẩy, người nổi tiếng kéo lúc đọc rồi trộn): 37.000 lượt mỗi giây, chậm nhất hơn 2 ms"],
 "Chạy trên 1 máy với 3.000 người dùng, không phải hàng trăm triệu. Facebook thật còn xếp hạng bằng thuật toán, phần đó mình không làm. Số đo để thấy xu hướng, không phải con số tuyệt đối.",
 "Khi một người bỏ theo dõi, bảng tin của bạn nên xử lý bài cũ của họ thế nào? Viết đáp án ở bình luận."))
out.append(page("search","Tìm kiếm trong hàng triệu bài viết: LIKE, chỉ mục đảo ngược, MySQL hay Elasticsearch?",
 "Gõ vài chữ và kết quả hiện ra trong chớp mắt. Mình đo tìm bằng LIKE, chỉ mục đảo ngược, MySQL FULLTEXT và Elasticsearch trên 1 triệu bài.",
 "Mình tạo 1 triệu bài viết, tìm bằng cách ngây thơ nhất (LIKE với dấu phần trăm ở đầu), rồi sửa bằng chỉ mục đảo ngược. Sau đó so MySQL FULLTEXT với Elasticsearch ở xếp hạng, gõ sai chính tả, và đo độ trễ cập nhật của chỉ mục.",
 "Số đo thật (1 triệu bài viết, 20 người tìm cùng lúc, 1 máy)",
 ["LIKE '%từ%': 1 người tìm mất gần 300 ms (khoảng 4 truy vấn mỗi giây); 20 người cùng lúc chỉ 46 truy vấn mỗi giây, có người chờ cả giây; một lần quét hết bảng 260 ms, với 100 triệu bài ước tính khoảng 26 giây","Chỉ mục đảo ngược: lập chỉ mục 1 triệu bài mất 14 giây; truy vấn 2 từ chưa đến 1 ms, 20 người cùng lúc khoảng 9.000 truy vấn mỗi giây, nhanh gần 200 lần","Truy vấn đơn giản: MySQL FULLTEXT và Elasticsearch ngang nhau, khoảng 8.000 truy vấn mỗi giây","Cần xếp hạng (2 từ phổ biến, hơn 36.000 bài khớp, lấy 20 bài liên quan nhất): MySQL 277 truy vấn mỗi giây, có lượt 869 ms; Elasticsearch khoảng 6.000 truy vấn mỗi giây, chậm nhất hơn 7 ms","Gõ sai 1 chữ cái: MySQL không trả bài nào; Elasticsearch tìm mờ vẫn trả kết quả, hơn 2.000 truy vấn mỗi giây","Độ trễ chỉ mục: bài mới ghi xong phải chờ khoảng 0,3–0,5 giây mới tìm thấy (5 lần đo: 280 đến 516 ms)"],
 "Thử với 1 triệu bài (không phải 100 triệu) trên 1 máy, văn bản là các từ ngẫu nhiên chứ không phải tiếng Việt thật (tiếng Việt có dấu cần thêm bước chuẩn hoá). Phần chia chỉ mục ra nhiều máy mình chỉ giải thích, chưa đo.",
 "Người dùng gõ không dấu, ca phe, thì làm sao vẫn tìm ra cà phê? Viết đáp án ở bình luận."))
out.append(page("rate-limit","Giới hạn tốc độ với Redis: cửa sổ cố định, nhật ký trượt hay thùng phiếu?",
 "Một người gửi hàng nghìn yêu cầu mỗi giây làm cả trang chậm. Mình so 3 cách đếm giới hạn tốc độ bằng Redis.",
 "Một kẻ gửi dồn dập làm cả trang web chậm với mọi người. Mình giả lập máy chủ, đo thiệt hại khi không giới hạn, rồi dựng bộ giới hạn tốc độ bằng Redis và so 3 cách đếm: cửa sổ cố định, nhật ký trượt, thùng phiếu (token bucket).",
 "Số đo thật (máy chủ giả lập ~500 yêu cầu mỗi giây, mỗi yêu cầu xử lý 2 ms; 20 người bình thường × 5 yêu cầu mỗi giây + 1 kẻ gửi 1.500 yêu cầu mỗi giây)",
 ["Không giới hạn: hàng đợi phình ra, người bình thường chờ trung bình gần 2 giây, người xui nhất gần 6 giây","Kịch bản ranh giới (100 yêu cầu cuối giây + 100 đầu giây kế): cửa sổ cố định cho qua 200 (gấp đôi mức cho phép), nhật ký trượt đúng 100, thùng phiếu 135 (có phiếu mới đổ vào lúc chờ, đúng thiết kế)","Bộ nhớ mỗi người dùng: nhật ký trượt khoảng 3.600 byte (tăng theo mức giới hạn), thùng phiếu khoảng 100 byte","Đọc rồi mới ghi (50 kết nối, 1.000 yêu cầu, giới hạn 100): cho qua cả 1.000; lệnh tăng nguyên tử cho qua đúng 100; đoạn mã chạy trong Redis cho qua 103","Tốc độ (10.000 người dùng, 50 kết nối): cửa sổ cố định 127.000 lượt mỗi giây, nhật ký trượt 116.000, thùng phiếu 216.000; lượt chậm nhất đều dưới 2 ms","Bật thùng phiếu 100 yêu cầu mỗi giây: người bình thường chờ trung bình 2,6 ms, chậm nhất 64 ms, không ai bị chặn nhầm; kẻ gửi dồn dập bị từ chối 92%"],
 "Máy chủ giả lập (mỗi yêu cầu 2 ms), không phải hệ thống thật, số đo cho thấy xu hướng. Phần chia nhỏ Redis theo khoá người dùng mình chỉ giải thích, chưa đo.",
 "Một người dùng đăng nhập trên hai điện thoại cùng lúc: bạn đếm giới hạn theo thiết bị hay theo tài khoản? Viết đáp án ở bình luận."))
# --- Kubernetes series ---
KS=[("intro","kubernetes-co-ban"),("pod-deploy","kubernetes-pod-deployment"),("service","kubernetes-service-gateway-api"),("config","kubernetes-configmap-secret"),("storage","kubernetes-storage"),("resources","kubernetes-resources-hpa"),("scheduling","kubernetes-scheduling"),("security","kubernetes-security"),("gitops-helm","kubernetes-helm-gitops"),("operators","kubernetes-operator-debug")]
for d,slug in KS:
    m=json.load(open("%s/%s/meta.json"%(K,d)))
    t=re.sub(r"\s*\|\s*namlabs\s*$","",m["title"]); t=re.sub(r"\s*\(Tập \d+/10[^)]*\)","",t)
    n=int(re.search(r"Tập (\d+)/10",m["title"]).group(1))
    t="Kubernetes tập %d: %s"%(n,t) if not t.lower().startswith("kubernetes") else t+" (tập %d/10)"%n
    out.append(page(slug,t,m["intro"][:155].rsplit(" ",1)[0]+"…" if len(m["intro"])>160 else m["intro"],m["intro"],m["numbers_title"],m["numbers"],m["honest"],m["exercise"]))
# index + sitemap
idx=open(ROOT+"/case-studies/index.html").read()
li="".join('<li><a href="/case-studies/%s/"><b>%s</b></a><br><span class="tag">%s</span></li>'%(s,e(t),e(d)) for s,t,d in out)
if "/case-studies/likes/" not in idx:
    idx=idx.replace("</ul></main>",li+"</ul></main>",1)
    idx=idx.replace("(cache, hàng đợi,","(thả tim, bảng tin, tìm kiếm, giới hạn tốc độ, cache, hàng đợi,").replace("Mỗi bài toán đều chạy demo thật và ghi lại số đo.","Mỗi bài toán đều chạy demo thật và ghi lại số đo. Có thêm loạt 10 bài Kubernetes (cụm kind, kubectl 1.38).")
    open(ROOT+"/case-studies/index.html","w").write(idx)
sm=open(ROOT+"/sitemap.xml").read()
add="".join("  <url>\n    <loc>https://namlabs.dev/case-studies/%s/</loc>\n    <lastmod>2026-12-19</lastmod>\n  </url>\n"%s for s,_,_ in out if "/case-studies/%s/<"%s not in sm)
sm=sm.replace("</urlset>",add+"</urlset>");open(ROOT+"/sitemap.xml","w").write(sm)
print(len(out),"pages")
