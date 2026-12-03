# লোকাল রান গাইড (RADO-FASHION / my-project)

এই ডকুমেন্টে আছে — এই প্রজেক্ট লোকাল মেশিনে চালাতে কী কী দরকার, কী কী ইতিমধ্যে সেটআপ করা হয়েছে, আর কীভাবে প্রতিদিন চালাবে।

---

## ১. যা যা লাগবে (Prerequisites)

| জিনিস | ভার্সন | এই মেশিনে অবস্থা |
|---|---|---|
| Node.js | ২০ বা তার বেশি | ✅ v24.13.1 |
| pnpm | ৯+ | ✅ 11.17.0 |
| PostgreSQL | ১৪+ | ✅ 18.7, `localhost:5432`-এ চলছে |
| `psql` CLI | যেকোনো | ✅ ইনস্টল করা আছে |

> `package.json`-এ `packageManager: pnpm@12.3.4` লেখা আছে, কিন্তু মেশিনে pnpm 11.17.0 দিয়েই সব কাজ করছে। `corepack` নিয়ে এরর দিলে `corepack enable && corepack prepare pnpm@12.3.4 --activate` চালাতে পারো।

---

## ২. যা ইতিমধ্যে করা হয়ে গেছে

1. **ডিপেন্ডেন্সি** — `node_modules` ইনস্টল করা আছে। নতুন করে দরকার হলে:
   ```bash
   cd /home/sigma/Desktop/project
   pnpm install
   ```

2. **ডাটাবেস** — PostgreSQL-এ `lndp` ডাটাবেস ব্যবহার করা হচ্ছে। সব টেবিল তৈরি করা হয়েছে:
   - Better Auth: `user`, `session`, `account`, `verification`
   - স্টোর: `store_products`, `store_orders`, `store_settings`, `store_rate_limits`, `store_taxonomies`

   স্কিমা ফাইল: `db/schema.sql` (বারবার চালালেও নিরাপদ — `IF NOT EXISTS` ব্যবহার করা)।

   ডাটাবেসে স্কিমা বসাতে / আপডেট করতে:
   ```bash
   cd /home/sigma/Desktop/project
   pnpm db:migrate
   ```

   > এই প্রজেক্টে `drizzle.config.ts` বা `drizzle/` মাইগ্রেশন ফোল্ডার নেই, তাই `drizzle-kit migrate` কমান্ড নেই। `db/schema.sql`-ই এখানে মাইগ্রেশন ফাইল — `pnpm db:migrate` সেটাই ডাটাবেসে অ্যাপ্লাই করে। `psql` দিয়েও করা যায়:
   ```bash
   PGPASSWORD=postgres psql -h localhost -U postgres -d lndp -f db/schema.sql
   ```

3. **`.env` কনফিগার** — `DATABASE_URL`, `BETTER_AUTH_SECRET`, `STORE_ADMIN_SETUP_TOKEN`, `STORE_ADMIN_EMAIL` সেট করা আছে। `.env` ফাইল `.gitignore`-এ আছে, তাই Git-এ যাবে না।

4. **অ্যাডমিন অ্যাকাউন্ট + ডেমো প্রোডাক্ট** — `/api/admin/setup` দিয়ে তৈরি করা হয়েছে (৬টি ডেমো প্রোডাক্ট সহ)।

5. **ডেভ সার্ভার** — `http://localhost:3000`-এ চালু আছে।

---

## ৩. প্রতিদিন চালানোর নিয়ম

```bash
cd /home/sigma/Desktop/project
pnpm dev
```

তারপর ব্রাউজারে খুলো:

- দোকান: **http://localhost:3000**
- অ্যাডমিন: **http://localhost:3000/admin** (লগইন লাগবে)
- প্রোডাক্ট ট্র্যাকিং: **http://localhost:3000/track-order**

সার্ভার বন্ধ করতে টার্মিনালে `Ctrl + C`।

### প্রোডাকশন বিল্ড টেস্ট

```bash
pnpm build
pnpm start
```

---

## ৪. অ্যাডমিন লগইন (শুধু লোকাল ডেভের জন্য)

| | |
|---|---|
| ইমেইল | `amitumi2234501@gmail.com` |
| পাসওয়ার্ড | `LocalDevPass123!` |

> ⚠️ এগুলো শুধু লোকাল টেস্টের জন্য। ডিপ্লয় করার আগে অবশ্যই পাসওয়ার্ড বদলাবে এবং `.env`-এর `BETTER_AUTH_SECRET` ও `STORE_ADMIN_SETUP_TOKEN` নতুন করে জেনারেট করবে।

পাসওয়ার্ড ভুলে গেলে `/admin/recover-password` পেজে `.env`-এর `STORE_ADMIN_SETUP_TOKEN` দিয়ে রিসেট করা যাবে।

`STORE_ADMIN_SETUP_TOKEN` দেখতে:

```bash
grep STORE_ADMIN_SETUP_TOKEN /home/sigma/Desktop/project/.env
```

---

## ৫. ডাটাবেস একদম নতুন করে সেটআপ করতে চাইলে

⚠️ নিচের কমান্ড দিলে সব ইউজার, প্রোডাক্ট ও অর্ডার মুছে যাবে।

```bash
export PGPASSWORD=postgres

# সব টেবিল মুছে ফেলো
psql -h localhost -U postgres -d lndp -c '
  DROP TABLE IF EXISTS "account", "session", "verification", "user",
    store_products, store_orders, store_settings,
    store_rate_limits, store_taxonomies CASCADE;'

# আবার স্কিমা তৈরি করো
pnpm db:migrate

# সার্ভার চালু করে ব্রাউজারে /admin/setup খুলে নতুন অ্যাডমিন বানাও
```

অথবা কমান্ড লাইন থেকেই অ্যাডমিন বানাতে:

```bash
curl -X POST http://localhost:3000/api/admin/setup \
  -H 'content-type: application/json' \
  -H 'origin: http://localhost:3000' \
  -d '{
    "name": "Store Admin",
    "email": "amitumi2234501@gmail.com",
    "password": "LocalDevPass123!",
    "setupToken": "এখানে-STORE_ADMIN_SETUP_TOKEN-বসাও"
  }'
```

---

## ৬. PostgreSQL বন্ধ থাকলে

```bash
sudo systemctl start postgresql
pg_isready        # "accepting connections" দেখালে ঠিক আছে
```

ডাটাবেসে ঢোকার জন্য:

```bash
PGPASSWORD=postgres psql -h localhost -U postgres -d lndp
```

---

## ৭. সাধারণ সমস্যা ও সমাধান

| সমস্যা | সমাধান |
|---|---|
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL বন্ধ। `sudo systemctl start postgresql` |
| `relation "store_products" does not exist` | `db/schema.sql` অ্যাপ্লাই করো (ধাপ ৫) |
| `Admin setup has already been completed` | ডাটাবেসে ইউজার আছে। লগইন করো, অথবা ধাপ ৫ অনুযায়ী রিসেট করো |
| `Too many setup attempts` | ১৫ মিনিট অপেক্ষা করো, অথবা `store_rate_limits` টেবিল খালি করো: `TRUNCATE store_rate_limits;` |
| পোর্ট ৩০০০ ব্যস্ত | `pnpm dev -- -p 3001` দিয়ে অন্য পোর্টে চালাও |
| প্রোডাক্ট ইমেজ আপলোড হচ্ছে না | `.env`-এর `BLOB_READ_WRITE_TOKEN` দরকার (Vercel Blob)। ইমেজ URL সরাসরি দিলেও কাজ করবে |
| লগইন/সেশন কাজ করছে না | `.env`-এর `BETTER_AUTH_URL="http://localhost:3000"` ঠিক আছে কিনা দেখো, আর `BETTER_AUTH_SECRET` খালি নয় কিনা দেখো |

---

## ৮. দরকারি কমান্ড এক নজরে

```bash
cd /home/sigma/Desktop/project

pnpm install                       # ডিপেন্ডেন্সি ইনস্টল
pnpm dev                           # ডেভ সার্ভার (localhost:3000)
pnpm build                         # ডাটাবেস মাইগ্রেশন + প্রোডাকশন বিল্ড
pnpm start                         # বিল্ড করা অ্যাপ চালাও
pnpm db:migrate                    # শুধু ডাটাবেস স্কিমা অ্যাপ্লাই / আপডেট

PGPASSWORD=postgres psql -h localhost -U postgres -d lndp -f db/schema.sql
PGPASSWORD=postgres psql -h localhost -U postgres -d lndp   # DB শেল
```

---

## ৯. ডিপ্লয় করার আগে চেকলিস্ট

- [ ] `.env`-এর `BETTER_AUTH_SECRET` নতুন করে জেনারেট করো: `openssl rand -base64 32`
- [ ] `STORE_ADMIN_SETUP_TOKEN` নতুন করো: `openssl rand -hex 32`
- [ ] অ্যাডমিন পাসওয়ার্ড বদলাও
- [ ] `DATABASE_URL` প্রোডাকশন ডাটাবেসের ঠিকানায় বদলাও
- [ ] Vercel Project Settings → Environment Variables-এ `DATABASE_URL` সেট করো (Production এবং Preview দুটোর জন্যই)
- [ ] `BETTER_AUTH_URL` প্রোডাকশন ডোমেইনে বদলাও
- [ ] ইমেজ আপলোড দরকার হলে `BLOB_READ_WRITE_TOKEN` সেট করো
- [ ] `.env` ফাইল কোথাও পাবলিকলি শেয়ার বা কমিট করো না

### Vercel-এ অটোমেটিক মাইগ্রেশন

`vercel-build` স্ক্রিপ্টের কারণে প্রতিটা deploy-এ আগে `db/schema.sql` অ্যাপ্লাই হয়, তারপর `next build` চলে। GitHub-এ push করলেই টেবিল/কলাম/ইনডেক্স তৈরি বা আপডেট হয়ে যাবে।

- মাইগ্রেশন শুধু স্কিমা বদলায় — কোনো demo/seed data insert করে না।
- কোনো production data delete করে না। স্ক্রিপ্টে `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `DROP TABLE`, `DROP COLUMN` থাকলে মাইগ্রেশন নিজেই বন্ধ হয়ে যায়।
- পুরো মাইগ্রেশন এক ট্রানজেকশনে চলে; কোনো স্টেটমেন্ট ফেল করলে কিছুই আধা-আপডেট হয় না।
- deploy-এর build log-এ `✓ Database schema is up to date` দেখলে বুঝবে মাইগ্রেশন সফল হয়েছে।
- `DATABASE_URL` সেট না থাকলে মাইগ্রেশন বাদ পড়ে শুধু warning দেয়, build ভাঙে না — তাই Vercel-এ env ভেরিয়েবল সেট করা জরুরি।

### Homepage collection sections

- Admin → Collections-এ প্রতিটা collection-এর পাশে চোখের (Eye) বাটন আছে। চোখ বন্ধ করলে ওই collection-এর section homepage থেকে সরে যায়, আবার চালু করলে ফিরে আসে।
- Homepage-এ প্রতিটা visible collection আলাদা section হিসেবে দেখায় (New Arrivals আগে, তারপর বাকিগুলো)।
