import { Link } from "react-router-dom"
import { WHY_PAK_CLAY } from "@/lib/about-content"

// Homepage strip: who we are (direct manufacturer, any colour/design).
export function WhyPakClay() {
  return (
    <section className="border-y border-border bg-muted">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="text-center font-heading text-4xl font-semibold sm:text-5xl">Why Buy From Pak Clay</h2>
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WHY_PAK_CLAY.map((r) => (
            <li key={r.title} className="rounded-xl border border-border bg-background p-6">
              <h3 className="text-lg font-semibold">{r.title}</h3>
              <p className="mt-2 text-muted-foreground">{r.body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-center">
          <Link to="/about" className="font-medium text-primary underline-offset-4 hover:underline">
            About Pak Clay
          </Link>
        </p>
      </div>
    </section>
  )
}
