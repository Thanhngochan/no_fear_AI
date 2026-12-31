// Câu đố "Nguồn nào mình bịa?" (/quiz): mỗi câu hai nguồn có thật và một nguồn do No Fear AI tự đặt ra.
// Nguồn thật đã được tra trên Crossref ngày 31/12/2026. Nguồn tự đặt (không có doi) không tìm thấy trên Crossref.
// Sửa câu hỏi thì tra lại từng nguồn trước khi đưa lên.

export type QuizSource = {
  title: string;
  by: string; // tác giả và năm
  journal: string;
  doi?: string; // không có doi = nguồn tự đặt ra
  note?: { en: string; vi: string };
};

export const QUIZ: readonly (readonly QuizSource[])[] = [
  [
    {
      title: "Chickens prefer beautiful humans",
      by: "Ghirlanda, Jansson & Enquist (2002)",
      journal: "Human Nature",
      doi: "10.1007/s12110-002-1021-6",
      note: { en: "The chickens and the students liked the same faces.", vi: "Gà và sinh viên thích cùng những gương mặt." },
    },
    {
      title: "Procrastinating penguins: Delayed feeding in captive colonies before public holidays",
      by: "Halvorsen & Quint (2019)",
      journal: "Polar Husbandry Quarterly",
    },
    {
      title: "Will humans swim faster or slower in syrup?",
      by: "Gettelfinger & Cussler (2004)",
      journal: "AIChE Journal",
      doi: "10.1002/aic.10389",
      note: { en: "They filled a pool to find out. The speed was about the same.", vi: "Họ làm đặc cả hồ bơi để thử. Tốc độ gần như không đổi." },
    },
  ],
  [
    {
      title: "Of flying frogs and levitrons",
      by: "Berry & Geim (1997)",
      journal: "European Journal of Physics",
      doi: "10.1088/0143-0807/18/4/012",
      note: { en: "It explains how a strong magnet can make a live frog float.", vi: "Bài giải thích vì sao nam châm mạnh làm ếch sống bay lơ lửng được." },
    },
    {
      title:
        "The case of the disappearing teaspoons: longitudinal cohort study of the displacement of teaspoons in an Australian research institute",
      by: "Lim, Hellard & Aitken (2005)",
      journal: "BMJ",
      doi: "10.1136/bmj.331.7531.1498",
      note: { en: "In five months, 56 of 70 teaspoons went missing.", vi: "Sau năm tháng, 56 trong 70 cái muỗng biến mất." },
    },
    {
      title: "Umbrella loss as a predictor of exam performance among commuting undergraduates",
      by: "Pemberley & Osei (2017)",
      journal: "Annals of Student Life Research",
    },
  ],
  [
    {
      title: "Does yawning in a lecture spread to the lecturer? A seat-by-seat study",
      by: "Castellan & Wray (2015)",
      journal: "Journal of Classroom Physiology",
    },
    {
      title: "Pigeons' discrimination of paintings by Monet and Picasso",
      by: "Watanabe, Sakamoto & Wakita (1995)",
      journal: "Journal of the Experimental Analysis of Behavior",
      doi: "10.1901/jeab.1995.63-165",
      note: { en: "The pigeons learned to tell the two painters apart.", vi: "Bồ câu học được cách phân biệt tranh của hai họa sĩ." },
    },
    {
      title: "Walking with coffee: Why does it spill?",
      by: "Mayer & Krechetnikov (2012)",
      journal: "Physical Review E",
      doi: "10.1103/PhysRevE.85.046117",
      note: { en: "Your steps can match the rhythm at which coffee sloshes.", vi: "Nhịp bước chân dễ trùng với nhịp cà phê sóng sánh trong ly." },
    },
  ],
  [
    {
      title: "Parachute use to prevent death and major trauma related to gravitational challenge: systematic review of randomised controlled trials",
      by: "Smith & Pell (2003)",
      journal: "BMJ",
      doi: "10.1136/bmj.327.7429.1459",
      note: { en: "They found no trials, for a fairly good reason.", vi: "Họ không tìm được thử nghiệm nào, lý do thì ai cũng đoán ra." },
    },
    {
      title: "Cold pizza and problem solving: Overnight storage and recall in dormitory samples",
      by: "Brandvold & Achterberg (2021)",
      journal: "Journal of Applied Campus Behaviour",
    },
    {
      title: "Swearing as a response to pain",
      by: "Stephens, Atkins & Kingston (2009)",
      journal: "NeuroReport",
      doi: "10.1097/WNR.0b013e32832e64b1",
      note: { en: "Most people kept a hand in icy water longer while swearing.", vi: "Đa số người thử ngâm tay trong nước đá lâu hơn khi được chửi thề." },
    },
  ],
  [
    {
      title: "Consequences of erudite vernacular utilized irrespective of necessity: problems with using long words needlessly",
      by: "Oppenheimer (2006)",
      journal: "Applied Cognitive Psychology",
      doi: "10.1002/acp.1178",
      note: { en: "Needlessly long words made the writer seem less intelligent.", vi: "Dùng từ dài không cần thiết làm người viết trông kém thông minh hơn." },
    },
    {
      title: "The Pen Is Mightier Than the Keyboard",
      by: "Mueller & Oppenheimer (2014)",
      journal: "Psychological Science",
      doi: "10.1177/0956797614524581",
      note: { en: "It compares taking notes by hand and on a laptop.", vi: "Bài so sánh ghi chép bằng tay với ghi bằng máy tính." },
    },
    {
      title: "Group chat silence before deadlines: A semester-long diary study of shared assignments",
      by: "Lindqvarn & Dorsey (2020)",
      journal: "International Review of Peer Learning Habits",
    },
  ],
];

// Dãy ô vuông để khoe điểm mà không lộ đáp án
export const scoreGrid = (results: readonly boolean[]) => results.map((ok) => (ok ? "🟩" : "🟥")).join("");
