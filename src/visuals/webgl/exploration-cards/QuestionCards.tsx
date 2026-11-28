import { QuestionLoop } from './QuestionLoop'
import { cardStories } from './stories'
import './question-cards.css'
export default function QuestionCards({ speed = 1, annotations = true, paused = false, frozen = false, layout = 'cards' }: { speed?: number; annotations?: boolean; paused?: boolean; frozen?: boolean; layout?: 'cards' | 'sections' }) {
  if (layout === 'sections') return <div className="exploration-question-sections" aria-label="Exploration business questions">{cardStories.map((story, index) => <section className={`exploration-question-section${index % 2 ? ' is-reversed' : ''}`} key={story.id} data-card={story.id}>
    <div className="exploration-section-container"><div className="exploration-section-layout"><div className="exploration-section-copy"><h2>{story.question}</h2><p>{story.copy}</p></div><div className="exploration-section-media"><QuestionLoop id={story.id} speed={speed} annotations={annotations} paused={paused} frozenLibrary={frozen ? {} : undefined} /></div></div></div>
  </section>)}</div>
  return <section className="exploration-question-cards" aria-label="Exploration business questions">{cardStories.map(story => <article className="exploration-question-card" key={story.id} data-card={story.id}>
    <div className="exploration-card-art"><QuestionLoop id={story.id} speed={speed} annotations={annotations} paused={paused} frozenLibrary={frozen ? {} : undefined} /></div>
    <h2>{story.question}</h2><p>{story.copy}</p>
    <a href="/website/mining/">Mining Exploration Platform <span aria-hidden="true">→</span></a>
  </article>)}</section>
}
