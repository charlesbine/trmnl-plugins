# frozen_string_literal: true

RSpec.describe 'Better Battery' do
  let(:variables) { { trmnl: { device: { percent_charged: 85 } } } }
  it_behaves_like 'a publishable recipe'

  it 'fits the gauge above the title bar on a Kindle landscape horizontal half' do
    screen = trmnl.render(view: 'half_horizontal', device: 'amazon_kindle_2024', variables:)
    expect(screen).to have_text('85%').and(have_no_overflow).and(have_no_overlapping_text)
    expect(screen.box('.layout svg').bottom).to be <= screen.box('.title_bar').top
  end

  { 'unknown' => 'No battery data', '12.5%' => 'No battery data', '0' => '0%', ' 085.5 ' => '86%' }.each do |charge, text|
    it "handles a charge reading of #{charge.inspect}" do
      screen = trmnl.render(view: 'full', variables: { trmnl: { device: { percent_charged: charge } } })
      expect(screen).to have_text(text)
    end
  end

  %w[full half_horizontal half_vertical quadrant].product(%i[landscape portrait]).each do |view, orientation|
    it "keeps the charge legible on X in #{orientation} #{view}" do
      screen = trmnl.render(view:, orientation:, device: 'v2', variables:)
      expect(screen).to have_text('85%')
      sizes = screen.evaluate("['.layout .value', '.layout .label'].map(s => parseFloat(getComputedStyle(document.querySelector(s)).fontSize))")
      expect(sizes.first).to be >= (view == 'full' ? 74 : 58)
      expect(sizes.last).to be >= 21
      if %w[half_vertical quadrant].include?(view)
        expect(screen.box('.layout svg').width / screen.box('.layout').width).to be >= 0.65
      end
    end
  end

  displays = [
    { device: 'og_png' }, { device: 'og_png', orientation: :portrait },
    { device: 'og_plus' }, { device: 'og_plus', orientation: :portrait },
    { device: 'v2' }, { device: 'v2', orientation: :portrait }
  ]
  %w[full half_horizontal half_vertical quadrant].product(displays).each do |view, display|
    [0, 14, 85, 100].each do |percentage|
      it "draws #{percentage}% in #{view} on #{TRMNLP::Testing.screen_name(display)}" do
        screen = trmnl.render(view:, **display,
                              variables: { trmnl: { device: { percent_charged: percentage } } },
                              custom_fields: { include_percentage: 'true' })
        expect(screen).to have_no_problems.and(have_no_leaked_text).and(have_no_overflow)
          .and(have_no_overlapping_text).and(fit_image_size_limit)
        expect(screen).to have_text("#{percentage}%")
        expect(screen).to have_css('svg[aria-label="Battery charge"]')
      end
    end

    it "hides numeric percentage in #{view} on #{TRMNLP::Testing.screen_name(display)}" do
      screen = trmnl.render(view:, **display, custom_fields: { include_percentage: 'false' })
      expect(screen).to have_no_problems.and(have_no_leaked_text).and(have_no_overflow)
        .and(have_no_overlapping_text)
      expect(screen.text).not_to include('%')
      expect(screen).to have_css('svg[aria-label="Battery charge"]')
    end
  end

  %w[full half_horizontal half_vertical quadrant].each do |view|
    it "retains content in dark #{view}" do
      light = trmnl.render(view:, device: 'v2')
      dark = trmnl.render(view:, device: 'v2', dark_mode: true)
      expect(dark).to keep_the_content_of(light).and(keep_each_image_of(light)).and(have_no_overflow)
    end

    it "shows missing battery data in #{view}" do
      screen = trmnl.render(view:, variables: { trmnl: { device: { percent_charged: nil } } })
      expect(screen).to have_text('No battery data').and(have_no_problems).and(have_no_overflow)
      expect(screen.text).not_to include('0%')
    end
  end
end
