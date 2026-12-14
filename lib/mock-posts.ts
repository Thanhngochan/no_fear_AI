// Dữ liệu mẫu, dùng khi CHƯA kết nối Supabase.
// Sau khi kết nối, bài viết sẽ lấy từ bảng "posts" trong database.
import type { Post } from "@/lib/types";

export const MOCK_POSTS: Post[] = [
  {
    "id": "00000000-0000-4000-8000-000000000001",
    "slug": "psychology-of-money-exam",
    "title": "The Psychology of Money was in the 2026 THPT Quốc gia English exam. Here's the lesson.",
    "excerpt": "Beat the competition while scrolling in bed: learn the idea behind a real exam passage in 4 minutes.",
    "body": "Fun fact for students: one reading passage in the 2026 THPT Quốc gia English exam, Vietnam's national high school exam (exam code 1101, questions 12 to 16) was adapted from **The Psychology of Money** by Morgan Housel.\n\n## What the passage was about\nThe idea comes from Housel's chapter \"Wealth is what you don't see\". When you see someone driving an expensive car, you assume they are rich. But the only thing you really know is that they had enough money, or enough credit, to get the car. Real wealth is the money **not spent**: savings and investments nobody can see.\n\n## Where opportunity cost comes in\nThe very next passage in the same exam (questions 17 to 26) was about the costs of environmental services and **opportunity cost**: the value of the best option you give up when you choose another.\n\nPut the two passages together:\n- Every big purchase has an opportunity cost: the savings, freedom or time that money could have bought instead.\n- Spending is easy to see and admire. Its opportunity cost is invisible, just like real wealth.\n\n## Try it yourself\n> Before buying something, ask: what is the next best thing this money could do for me?\n\n## Study tip\n- Learn key terms in context: `opportunity cost`, `net benefit forgone`, `disproportionate share`.\n- Reading short English essays about money and economics is good practice for passages like these.\n\nWant more? Read my review of The Art of Spending Money, Housel's follow-up book about spending well.",
    "category": "reviews",
    "tags": ["psychology-of-money", "morgan-housel", "thpt-exam", "english"],
    "rating": 5,
    "read_mins": 4,
    "created_at": "2026-12-06T09:00:00Z"
  },
  {
    "id": "00000000-0000-4000-8000-000000000002",
    "slug": "hamlet-doctrine",
    "title": "The Hamlet Doctrine: why knowing is not the same as doing",
    "excerpt": "A philosopher and a psychoanalyst read Hamlet as a play about being stuck. It hit close to home.",
    "body": "The Hamlet Doctrine: Knowing Too Much, Doing Nothing (2013) is written by philosopher Simon Critchley and psychoanalyst Jamieson Webster. It is not a study guide. It is a conversation between the play and thinkers such as Freud, Lacan, Nietzsche, Schmitt and Benjamin.\n\n## The big idea\nHamlet knows what he should do, yet he does not act. The authors argue this is the modern condition: **knowing something does not move us to act on it**. Knowledge can even become a reason to wait.\n\n## What surprised me\n- They call Hamlet, in a sense, a play about nothing.\n- They make a strong case that **Ophelia** is the real hero of the story.\n- Themes I did not expect: politics, religion, desire and how hard it is to love.\n\n## Why it matters to me\n> I can read ten tutorials and still not build the thing.\n\nThis book made me notice my own \"Hamlet mode\" as a student. Now I set myself a rule: after learning something, build one small thing with it the same day.\n\n## Who should read it\nReaders who like philosophy and have read or watched Hamlet first. It is dense in places, so take it slowly.",
    "category": "reviews",
    "tags": ["hamlet", "philosophy", "procrastination"],
    "rating": 4,
    "read_mins": 5,
    "created_at": "2026-12-02T09:00:00Z"
  },
  {
    "id": "00000000-0000-4000-8000-000000000003",
    "slug": "art-of-spending-money",
    "title": "The Art of Spending Money, read on a student budget",
    "excerpt": "Morgan Housel on spending as a reflection of what you value. Calm, practical, no budgeting spreadsheets.",
    "body": "Morgan Housel, author of The Psychology of Money, turns from saving to the harder question: how to spend well. The book is short essays rather than rules.\n\n## Ideas I keep coming back to\n- **Spending shows your values.** Every purchase is partly an emotional decision.\n- **Enough is a skill.** Knowing when you have enough protects you from lifestyle creep.\n- **Time is the real return.** Money is most useful when it buys control over your time.\n- **Don't compare.** Other people's spending on social media is a bad benchmark.\n- **Peace of mind is a luxury worth paying for.**\n\n## How I'm using it\nBefore any purchase over a small amount, I ask: will this still matter to me in a year? I also count my freelance income as \"time bought back\" for study, not as money to upgrade my stuff.\n\n## My honest take\nIf you have read his first book, some ideas will feel familiar. Still, it is gentle and easy to finish in a weekend.",
    "category": "reviews",
    "tags": ["morgan-housel", "personal-finance"],
    "rating": 5,
    "read_mins": 4,
    "created_at": "2026-11-24T09:00:00Z"
  },
  {
    "id": "00000000-0000-4000-8000-000000000004",
    "slug": "notebooklm-study",
    "title": "NotebookLM as a study partner: honest notes",
    "excerpt": "Answers grounded in my own sources, with citations. Useful, with limits.",
    "body": "NotebookLM is Google's AI notebook. You upload your own sources, such as PDFs, notes or links, and it answers questions using those sources, with citations back to the passage.\n\n## What worked\n- Asking \"explain this chapter like I'm new\" on my lecture slides.\n- Clicking a citation to check the exact sentence it used.\n- Turning a long reading into a short list of questions to test myself.\n\n## Limits I noticed\n- It is only as good as what you upload. Missing sources, missing answers.\n- I still verify anything important. AI summaries can be confidently wrong.\n\n> Rule I follow: never paste private client data into any AI tool unless the client agreed.",
    "category": "ai-learning",
    "tags": ["notebooklm", "note-taking", "study-tools"],
    "rating": 4,
    "read_mins": 3,
    "created_at": "2026-11-30T09:00:00Z"
  },
  {
    "id": "00000000-0000-4000-8000-000000000005",
    "slug": "zapier-ai-tutor",
    "title": "Learning Zapier with an AI tutor: what helped",
    "excerpt": "How I used a chatbot to debug my first Zaps without letting it think for me.",
    "body": "When I started building Zaps I used an AI chatbot as a tutor, not as a crutch.\n\n## Prompts that worked\n- \"Here is my Zap step and the error text. What are three likely causes?\"\n- \"Quiz me on the difference between a trigger and an action.\"\n- \"Review this workflow plan. What could break if the form field is empty?\"\n\n## What I avoid\n- Pasting real API keys or customer emails into the chat. I replace them with `XXXX`.\n- Copying a fix without understanding why it works.\n\nThe best result: I can now explain my own workflows to a client, which is what they pay for.",
    "category": "ai-learning",
    "tags": ["zapier", "chatbots", "automation"],
    "rating": 4,
    "read_mins": 3,
    "created_at": "2026-11-18T09:00:00Z"
  },
  {
    "id": "00000000-0000-4000-8000-000000000006",
    "slug": "fraud-detection-basics",
    "title": "How fraud detection spots unusual transactions",
    "excerpt": "Rules, behaviour baselines and human review: a defender's overview.",
    "body": "Payment fraud detection is mostly about one question: does this action look like this customer?\n\n## Layer 1: rules\nSimple checks catch obvious cases, for example a card used in two countries within an hour, or many small purchases in a few minutes (a **velocity** check).\n\n## Layer 2: behaviour models\nMachine learning models learn what is normal for each account: usual amounts, devices, times of day. Each new transaction gets a **risk score**.\n\n## Layer 3: people\nHigh scores go to human analysts or trigger a step-up check, such as a one-time code.\n\n## The hard trade-off\n- Too strict: real customers get blocked (false positives) and leave.\n- Too loose: fraud gets through.\n\n> Good fraud systems are tuned, measured and reviewed, never \"set and forget\".",
    "category": "security",
    "tags": ["fraud-detection", "machine-learning", "defensive-security"],
    "rating": null,
    "read_mins": 5,
    "created_at": "2026-11-27T09:00:00Z"
  },
  {
    "id": "00000000-0000-4000-8000-000000000007",
    "slug": "botnets-defenders",
    "title": "Botnets explained: how defenders find and dismantle them",
    "excerpt": "What a botnet is, warning signs on your network, and how takedowns work.",
    "body": "A botnet is a group of infected devices controlled remotely by an attacker through a **command-and-control** (C2) server. Owners usually have no idea their device is involved.\n\n## A famous example\nIn 2016 the Mirai botnet spread through internet-connected cameras and routers that still used default passwords, then flooded websites with traffic.\n\n## Warning signs\n- Devices talking to unknown hosts at regular intervals.\n- Unusual outbound traffic at night.\n- A router or camera that suddenly runs slowly.\n\n## How defenders respond\n- Patch devices and change default passwords.\n- Monitor and restrict outbound traffic.\n- Researchers and law enforcement can **sinkhole** C2 domains so infected devices talk to a harmless server instead.\n\n> This post is for understanding and defence only.",
    "category": "security",
    "tags": ["botnets", "network-security", "defensive-security"],
    "rating": null,
    "read_mins": 5,
    "created_at": "2026-11-20T09:00:00Z"
  }
];
