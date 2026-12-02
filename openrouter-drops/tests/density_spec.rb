# frozen_string_literal: true

require 'json'

RSpec.describe 'Model density' do
  let(:now) { Time.utc(2026, 11, 6, 12) }
  let(:mocks) do
    { '*' => { json: JSON.parse(File.read(File.join(__dir__, 'fixtures/models.json'))) } }
  end

  displays = [
    { device: 'og_png' }, { device: 'og_png', orientation: :portrait },
    { device: 'og_plus' }, { device: 'og_plus', orientation: :portrait },
    { device: 'v2' }, { device: 'v2', orientation: :portrait }
  ]
  displays.each do |display|
    it "fits the ranked list to the vertical half on #{TRMNLP::Testing.screen_name(display)}" do
      screen = trmnl.render(view: 'half_vertical', **display, mocks:, now:)
      count = display[:device] == 'v2' ? 7 : 3
      expect(screen).to have_css('.item .index', exact_text: count.to_s)
      expect(screen).to have_css('.item', count: count)
      expect(screen).to have_no_overflow.and(have_no_overlapping_text)
    end
  end

  # Minimum rendered sizes from the X mashup review (CSS pixels).
  { 'half_vertical' => [21, 16], 'half_horizontal' => [30, 16], 'quadrant' => [35, 21] }.each do |view, (title, label)|
    %i[landscape portrait].each do |orientation|
      it "keeps model names and details legible on X in #{orientation} #{view}" do
        screen = trmnl.render(view:, device: 'v2', orientation:, mocks:, now:)
        selector = view == 'half_vertical' ? '.item' : '.layout'
        sizes = screen.evaluate(<<~JS)
          ['.title', '.label'].map(cls => Math.min(...Array.from(document.querySelectorAll('#{selector} ' + cls))
            .filter(el => el.checkVisibility()).map(el => parseFloat(getComputedStyle(el).fontSize))))
        JS
        expect(screen).to have_css("#{selector} .title").and(have_css("#{selector} .label"))
        expect(sizes.first).to be >= title
        expect(sizes.last).to be >= label
      end
    end
  end

  displays.product(%w[newest cost context]).each do |display, sort|
    it "uses the available full-screen space for #{sort} on #{TRMNLP::Testing.screen_name(display)}" do
      screen = trmnl.render(view: 'full', **display, mocks:, now:,
                            custom_fields: { sort_by: sort, model_type: 'all', added_within: 'all' })
      expect(screen).to have_no_problems.and(have_no_leaked_text).and(have_no_overflow)
        .and(have_no_overlapping_text).and(have_no_text_clamped_with_room_to_spare)
        .and(fit_image_size_limit)
      rows = screen.evaluate(<<~JS)
        [...document.querySelectorAll('tbody tr')]
          .filter(row => row.checkVisibility() && row.querySelectorAll('td').length > 1)
          .map(row => row.getBoundingClientRect().toJSON())
      JS
      minimum = display[:device] == 'v2' ? 10 : 5
      expect(rows.length).to be >= minimum
      expect(rows.first.fetch('top')).to be < screen.box('.layout').height * 0.3
      # Sufficient catalog rows should reach the lower screen, without a floating disclaimer gap.
      expect(rows.last.fetch('bottom')).to be > screen.box('.layout').height * 0.7
    end
  end
end
