import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getCountries, getCountry, getOverview } from "../api/client";
import { compact, Loading, Photo, useLoad } from "../components/ui";
import Blindspots from "../components/Blindspots";

/* Giga-style content page: section picker, big title, intro, photo, then sections. */
function InfoPage({ group, title, intro, photo, children }) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  return (
    <>
      <section className="hero tinted" style={{ paddingBlock: "40px 32px" }}>
        <div className="wrap stack" style={{ gap: 28 }}>
          {group && (
            <select className="country-select" aria-label="Go to page in this section" value={pathname} onChange={(e) => nav(e.target.value)}>
              {group.map(([to, label]) => <option key={to} value={to}>{label}</option>)}
            </select>
          )}
          <h1 style={{ fontWeight: 600 }}>{title}</h1>
          <p className="lede">{intro}</p>
        </div>
      </section>
      {photo && <div className="wrap"><Photo name={photo} alt="" style={{ aspectRatio: "16 / 8" }} /></div>}
      <section className="section">
        <div className="wrap prose" style={{ maxWidth: 820, margin: 0 }}>{children}</div>
      </section>
    </>
  );
}

function useHashScroll() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }, [hash]);
}

const WHAT_WE_DO = [["/how-we-work", "How We Work"], ["/solutions", "Our Solutions"]];
const WHO = [["/our-story", "Our Story"], ["/our-data", "Our Data"]];
const INVOLVED = [["/governments", "Governments"], ["/partners", "NGOs and Donors"]];
const RESOURCES = [["/stories", "Data Stories"], ["/faq", "FAQ"]];

export function HowWeWork() {
  useHashScroll();
  return (
    <InfoPage group={WHAT_WE_DO} title="How We Work" photo="slide-map"
      intro="EduCycle turns four open datasets into one decision: where reusable learning resources should go next. We do it in three steps.">
      <h2 id="measure">Measure</h2>
      <p>We score every country on two leaks. The <strong>Access leak</strong> counts children who are not in school. The <strong>Learning leak</strong> counts school time that does not turn into learning, using learning-adjusted years of school. Each score runs from 0 to 100, where 90 means worse than 90% of the countries we rank. Girls and boys are always shown side by side.</p>
      <h2 id="group">Group</h2>
      <p>Countries with similar leak patterns need similar help. A simple machine-learning method called k-means puts them into groups, such as "in school, not learning" or "compound crisis", so each group gets the kind of support that fits it.</p>
      <h2 id="allocate">Allocate</h2>
      <p>The Kit Planner splits a fixed number of reusable learning kits across countries, weighted by priority and by how many children are out of school. It reports the learner-years the kits serve and the single-use kits they replace.</p>
      <div><Link to="/planner" className="btn solid">Try the Kit Planner</Link></div>
    </InfoPage>
  );
}

export function Solutions() {
  return (
    <InfoPage group={WHAT_WE_DO} title="Our Solutions" photo="slide-planner"
      intro="Three tools, one goal: send learning resources where they will be used, not wasted.">
      <h2>Education Leak Map</h2>
      <p>A world map coloured by the size of each country's access and learning leaks. Search any country or tap it on the map.</p>
      <div><Link to="/map" className="btn">Open the map</Link></div>
      <h2>Country Profiles</h2>
      <p>For each country: both leak scores, girls vs boys in secondary school, a 2030 out-of-school outlook, a suggested focus and the data that is missing.</p>
      <div><Link to="/country/NER" className="btn">See a country</Link></div>
      <h2>Kit Planner</h2>
      <p>Enter how many reusable kits you have and how long they last. EduCycle shows where to send them and how much single-use material they save.</p>
      <div><Link to="/planner" className="btn">Plan kits</Link></div>
    </InfoPage>
  );
}

export function OurStory() {
  return (
    <InfoPage group={WHO} title="Our Story" photo="slide-country"
      intro={<>It began with a question: <em>where are education resources being wasted?</em></>}>
      <h2>Born at a hackathon</h2>
      <p>EduCycle was built in 48 hours by a team of three students for the 10Alytics Global Hackathon 2026, Education track. The challenge asked how education data could reduce waste and support SDG 12: Responsible Consumption and Production.</p>
      <p>We noticed that money spent on textbooks, classrooms and devices is lost in two ways: when children never reach school, and when children sit in class without learning. The World Bank's Learning Poverty measure splits the problem the same way, so we built our tool around those two leaks.</p>
      <h2>What we believe</h2>
      <ul>
        <li>Every number should show its source and its year.</li>
        <li>Missing data should be shown as missing, never as zero.</li>
        <li>Reusable resources should go where they will actually be used.</li>
      </ul>
      <div><Link to="/our-data" className="btn">See our data</Link></div>
    </InfoPage>
  );
}

export function OurData() {
  const ov = useLoad(getOverview, []);
  return (
    <InfoPage group={WHO} title="Our Data" photo="slide-method"
      intro="EduCycle uses only four public datasets, provided by the hackathon through Our World in Data.">
      <ul>
        <li><strong>Share of population with no formal education</strong>, OECD, up to 2020</li>
        <li><strong>Learning-Adjusted Years of School</strong>, World Bank, 2010 to 2020</li>
        <li><strong>Girls and boys enrolled in secondary school</strong>, UNESCO Institute for Statistics</li>
        <li><strong>Out-of-school children</strong> of primary and secondary age, UNESCO Institute for Statistics, up to 2019</li>
      </ul>
      {ov.data && <p>Together they let us rank <strong>{ov.data.headline.countries_analysed} countries</strong> on both leaks.</p>}
      <h2>Gaps we found</h2>
      <p>Some countries have no out-of-school count at all, including Nigeria, China and Pakistan. We show these gaps openly, because a gap is a reason to collect data before spending money.</p>
      <Blindspots top={40} title="High-priority countries with missing data" />
      <div><Link to="/method" className="btn">Read the full method</Link></div>
    </InfoPage>
  );
}

export function Governments() {
  return (
    <InfoPage group={INVOLVED} title="Governments" photo="cause-access"
      intro="EduCycle is built for ministries of education and planning teams who must decide where limited learning resources go.">
      <h2>What EduCycle can help you answer</h2>
      <ul>
        <li>Is our bigger problem children out of school, or children not learning in school?</li>
        <li>Are girls falling behind boys in secondary school?</li>
        <li>If the trend continues, how many children will be out of school in 2030?</li>
        <li>Where should a fixed stock of reusable kits go first?</li>
      </ul>
      <h2>Next step</h2>
      <p>Today EduCycle works at country level. With national data, the same method could rank states or districts.</p>
      <div className="btn-row"><Link to="/map" className="btn solid">Find your country</Link><Link to="/contact" className="btn">Contact us</Link></div>
    </InfoPage>
  );
}

export function Partners() {
  return (
    <InfoPage group={INVOLVED} title="NGOs and Donors" photo="cause-learning"
      intro="If you fund or deliver learning materials, EduCycle helps you show why each kit goes where it goes.">
      <h2>How you could use it</h2>
      <ul>
        <li>Compare countries on both leaks before choosing where to work.</li>
        <li>Use the Kit Planner to split a donation and report learner-years served.</li>
        <li>Point to data gaps that need funding for new surveys.</li>
      </ul>
      <div className="btn-row"><Link to="/planner" className="btn solid">Open the Kit Planner</Link><Link to="/contact" className="btn">Contact us</Link></div>
    </InfoPage>
  );
}

function storyFor(d) {
  const o = d.metrics.out_of_school, f = d.forecast_2030;
  if (!o) return { title: `${d.name}: the data gap that hides out-of-school children`, tag: "Data gap" };
  if (f && f.trend_per_year > 0) return { title: `${d.name}: ${compact(o.total)} children out of school in ${o.year}, and the trend is rising`, tag: "Data story" };
  if (f && f.trend_per_year < 0) return { title: `${d.name}: ${compact(o.total)} children out of school in ${o.year}, and the trend is falling`, tag: "Data story" };
  return { title: `${d.name}: ${compact(o.total)} children out of school in ${o.year}, the latest count we have`, tag: "Data story" };
}
const STORY_PHOTOS = ["story-niger", "story-nigeria", "story-india", "cause-access", "cause-learning", "slide-country"];

export function Stories() {
  const cs = useLoad(getCountries, []);
  const [list, setList] = useState(null);
  useEffect(() => {
    if (!cs.data) return;
    const codes = ["NER", "NGA", "IND", ...cs.data.slice(0, 6).map((c) => c.code).filter((c) => !["NER", "NGA", "IND"].includes(c))].slice(0, 6);
    Promise.all(codes.map((c) => getCountry(c).catch(() => null))).then((r) => setList(r.filter(Boolean)));
  }, [cs.data]);
  return (
    <>
      <section className="hero tinted" style={{ paddingBlock: "40px 32px" }}>
        <div className="wrap stack" style={{ gap: 24 }}>
          <h1 style={{ fontWeight: 600 }}>Data Stories</h1>
          <p className="lede">Short stories written straight from the data, for the countries with the biggest leaks.</p>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          {!list ? <Loading /> : (
            <div className="grid-3">
              {list.map((d, k) => (
                <Link key={d.code} to={`/country/${d.code}`} className="card">
                  <div style={{ position: "relative" }}>
                    <Photo name={STORY_PHOTOS[k % STORY_PHOTOS.length]} alt="" />
                    <span className="pill">{storyFor(d).tag}</span>
                  </div>
                  <h3>{storyFor(d).title}</h3>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

const FAQS = [
  ["What is EduCycle?", "A tool that shows where education resources are likely wasted, because children are out of school or not learning, and plans where reusable learning kits do the most good."],
  ["Does EduCycle use AI?", "It uses simple machine learning (k-means) to group similar countries, and a straight-line trend for the 2030 outlook. It does not use a chatbot or large language model."],
  ["What does a score of 90 mean?", "The country is worse than 90% of the countries we rank. It is not a percentage of children."],
  ["Why is a country missing?", "We only rank countries that have both a learning score and an access score in our four datasets. Missing data is shown as missing, never as zero."],
  ["Does EduCycle measure spending?", "No. A leak means children are missing out on school or learning, so resources there are likely under-used."],
  ["Why girls vs boys only?", "Our datasets split enrolment by gender but not by wealth or location."],
];

export function Faq() {
  return (
    <InfoPage group={RESOURCES} title="FAQ" intro="Quick answers about how EduCycle works.">
      {FAQS.map(([q, a]) => (
        <details key={q} className="faq">
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </InfoPage>
  );
}

export function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <InfoPage title="Contact us"
      intro="EduCycle welcomes feedback from governments, NGOs, donors and researchers. Leave a few details and we will get back to you.">
      {sent ? (
        <p className="note" role="status">Thanks! This is a hackathon demo, so your message was not sent anywhere.</p>
      ) : (
        <form className="stack" style={{ gap: 18 }} onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <label className="field">First Name<input required placeholder="Enter your first name" /></label>
          <label className="field">Last Name<input required placeholder="Enter your last name" /></label>
          <label className="field">Email<input type="email" required placeholder="Email address" /></label>
          <label className="field">Organisation<input placeholder="Ministry, NGO, university…" /></label>
          <label className="field">Message<textarea rows="5" required placeholder="How can we help?" /></label>
          <div><button className="btn solid" type="submit">Send message</button></div>
        </form>
      )}
    </InfoPage>
  );
}
