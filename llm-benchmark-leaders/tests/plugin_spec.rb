# frozen_string_literal: true

require 'json'

RSpec.describe 'LLM Benchmark Leaders' do
  let(:mocks) do
    { 'https://api.zeroeval.com/leaderboard/models/full?justCanonicals=true' => {
      json: JSON.parse(File.read(File.join(__dir__, 'fixtures/models.json')))
    } }
  end
  let(:now) { Time.utc(2026, 11, 6, 12) }
  it_behaves_like 'a publishable recipe'

  let(:full_feed) do
    mocks.transform_values do |response|
      extra_rows = Array.new(7) { |i| response[:json].first.merge('name' => "Sample model #{i + 1}", 'gpqa_score' => 0.5) }
      { json: response[:json] + extra_rows }
    end
  end

  it 'uses the X screen height for ranked rows and preserves the model names' do
    screen = trmnl.render(view: 'full', device: 'v2', orientation: :landscape, mocks: full_feed, now:)
    metrics = screen.evaluate(<<~JS)
      (() => {
        const table = document.querySelector('.benchmark-table');
        const rows = [...table.tBodies[0].rows].filter(row => row.offsetHeight > 0);
        const bounds = table.getBoundingClientRect();
        const layout = table.parentElement.getBoundingClientRect();
        return {
          names: rows.map(row => row.cells[0].textContent.trim()),
          fill: bounds.height / layout.height,
          topGap: Math.abs(bounds.top - layout.top),
          bottom: bounds.bottom,
          footer: document.querySelector('.title_bar').getBoundingClientRect().top
        };
      })()
    JS
    expect(metrics.fetch('names').length).to be_between(14, 20)
    expect(metrics.fetch('names')).to include('Claude Mythos Preview')
    expect(metrics.fetch('fill')).to be_between(0.90, 1.01)
    expect(metrics.fetch('topGap')).to be < 2
    expect(metrics.fetch('bottom')).to be <= metrics.fetch('footer') + 1
  end

  %w[half_horizontal half_vertical quadrant].product(%i[landscape portrait]).each do |view, orientation|
    it "uses the available space for ranked models on X in #{orientation} #{view}" do
      screen = trmnl.render(view:, device: 'v2', orientation:, mocks: full_feed, now:)
      rows = screen.evaluate(<<~JS)
        [...document.querySelector('tbody').rows].filter(row => row.cells.length > 1 && row.offsetHeight > 0)
          .map(row => row.getBoundingClientRect().toJSON())
      JS
      expect(rows.size).to be >= (view == 'half_vertical' ? 9 : 5)
      expect(screen.box('table').height / screen.box('.layout').height).to be >= 0.75
      expect(rows.last.fetch('bottom')).to be <= screen.box('.title_bar').top
      expect(screen).to have_no_overlapping_text.and(have_no_overflow)
    end
  end

  it 'preserves the full model name and displays provider markup as text in the horizontal half' do
    model = { 'name' => 'Claude Mythos Preview <b>Lab</b>', 'gpqa_score' => 0.9 }
    screen = trmnl.render(view: 'half_horizontal', mocks: mocks.transform_values { { json: [model] } }, now:)
    expect(screen.evaluate("document.querySelector('tbody td').textContent.trim()")).to eq(model.fetch('name'))
  end

  %w[full half_horizontal half_vertical quadrant].each do |view|
    it "distinguishes an empty leaderboard from an unavailable feed in #{view}" do
      { [] => 'No scores reported', { 'error' => 'Unavailable' } => 'Leaderboard unavailable' }.each do |feed, message|
        screen = trmnl.render(view:, mocks: mocks.transform_values { { json: feed } }, now:)
        expect(screen).to have_text(message)
      end
    end

    %i[landscape portrait].each do |orientation|
      it "fits #{view} in #{orientation}" do
        screen = trmnl.render(view:, orientation:, device: 'og_png', mocks:, now:)
        expect(screen).to have_no_problems.and(have_no_leaked_text).and(have_no_overflow)
          .and(have_no_overlapping_text).and(fit_image_size_limit)
        expect(screen).to have_css('.layout').and(have_css('.title_bar'))
        if view == 'half_vertical' && orientation == :landscape
          gap = screen.evaluate(<<~JS)
            (() => {
              const [model, score] = document.querySelector('tbody tr').cells;
              const bounds = cell => cell.querySelector('.label').getBoundingClientRect();
              return bounds(score).left - bounds(model).right;
            })()
          JS
          expect(gap).to be >= 6
          expect(screen.evaluate("document.querySelector('.benchmark-context').offsetWidth")).to eq(0)
        end
      end
    end
  end
end
