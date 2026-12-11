
import Explorer from "@/components/Explorer";

export default function Home() {
  return (
    <>
      <section className="hero">
        <span className="eyebrow">
          ✦ INDIA'S TEACHER DISCOVERY PLATFORM
        </span>

        <h1>
          The right teacher
          <br />
          changes everything.
        </h1>

        <p>
          Discover, compare and evaluate teachers for your
          JEE and NEET preparation. Make smarter learning
          decisions with student-powered ratings and reviews.
        </p>

        <div className="hero-search">
          <input
            type="text"
            placeholder="Explore teachers, subjects and institutes..."
            readOnly
            aria-label="Teacher search"
          />
          <a href="#explore" className="btn">
            Explore teachers →
          </a>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">EXPLORE BY SUBJECT</span>
            <h2>Find your subject</h2>
            <p>Discover teachers who match your preparation needs.</p>
          </div>
        </div>

        <div className="subject-grid">
          {[
            ["⚛", "Physics", "Concepts & numericals"],
            ["◈", "Organic Chemistry", "Reactions & mechanisms"],
            ["⚗", "Physical Chemistry", "Numerical practice"],
            ["◇", "Inorganic Chemistry", "NCERT & concepts"],
            ["❀", "Botany", "Plant biology"],
            ["⌘", "Zoology", "Animal biology"],
            ["∑", "Maths", "Advanced problem solving"],
          ].map(([icon, name, desc]) => (
            <a
              key={name}
              href={`/?subject=${encodeURIComponent(name)}#explore`}
              className="subject-card"
            >
              <span className="subject-icon">{icon}</span>
              <span>
                <strong>{name}</strong>
                <small>{desc}</small>
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="section" id="explore">
        <Explorer />
      </section>

      <footer className="footer">
        <div className="footer-inner">
          <div>
            <strong>SHIK-SHAK</strong>
            <div>Find the teacher. Find your edge.</div>
          </div>
          <span>Built for students. Powered by opinions.</span>
        </div>
      </footer>
    </>
  );
}
