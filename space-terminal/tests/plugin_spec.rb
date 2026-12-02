# frozen_string_literal: true

require 'json'

RSpec.describe 'Space Terminal' do
  let(:now) { Time.utc(2026, 11, 22) }
  it_behaves_like 'a publishable recipe'

  config = JSON.parse(File.read('.preflight.json'))
  scenarios = config.fetch('scenarios')
  slots = %w[full half_horizontal half_vertical quadrant]
  displays = %w[og_png v2].product(%w[landscape portrait])
  artwork_base = 'https://raw.githubusercontent.com/charlesbine/trmnl-plugins/main/space-terminal/'
  artwork_overrides = Dir.glob('artwork/*/*.jpg').to_h { |path| ["#{artwork_base}#{path}", path] }

  full_matrix_presets = %w[mission_brief docking_clearance signal_intercept surface_survey mission_log station_plate solar_map]

  scenarios.each do |preset, scenario|
    views = full_matrix_presets.include?(preset) ? slots : %w[full]
    profiles = views == slots ? displays : displays.select { |_, orientation| orientation == 'landscape' }
    profiles.product(views).each do |(device, orientation), view|
      it "renders #{preset} on #{device} #{orientation} #{view}" do
        screen = trmnl.render(device: device, orientation: orientation, view: view, now: scenario.fetch('now'),
                              custom_fields: scenario.fetch('custom_fields'),
                              asset_overrides: artwork_overrides)
        expect(screen).to have_text(scenario.fetch('expect_text')).and(have_no_transform_error)
          .and(have_no_problems).and(have_no_overflow).and(have_no_overlapping_text)
        if device == 'v2' && orientation == 'landscape' && view == 'full'
          view_box = screen.box('.view--full')
          artwork = screen.box('.terminal-full > :is(.terminal-screen, .departure-pass)')
          %i[left top right bottom].each do |edge|
            expect(artwork.public_send(edge)).to be_within(1).of(view_box.public_send(edge))
          end
          case preset
          when 'boarding_pass'
            expect(screen.box('.departure-times').bottom - view_box.top).to be > view_box.height * 0.78
          when 'departure_board'
            last_flight = screen.box('.terminal-board-row:has(+ .terminal-board-footer) .terminal-board-code')
            expect(last_flight.bottom - view_box.top).to be > view_box.height * 0.80
          when 'mission_brief'
            panels = screen.box('.terminal-brief-panels')
            expect(panels.width).to be > view_box.width * 0.9
            expect(view_box.bottom - panels.bottom).to be < view_box.height * 0.05
            expect(screen.evaluate("document.querySelector('.terminal-ship-photo').naturalWidth")).to be >= 1000
          when 'surface_survey'
            map = screen.box('.st-survey-map')
            expect(map.width.to_f / map.height).to be_within(0.01).of(560.0 / 350)
          when 'system_status'
            expect(screen).to have_text('RES:1872x1404')
            temperature = screen.box('.terminal-graphs > :first-child')
            radiation = screen.box('.terminal-graphs > :last-child')
            expect(temperature.width).to be > view_box.width * 0.9
            expect(radiation.width).to be_within(1).of(temperature.width)
            expect(radiation.top).to be > temperature.bottom
          when 'docking_clearance'
            expect(screen.evaluate("document.querySelector('.st-dock-map') !== null")).to eq(true)
          when 'docking_ring'
            expect(screen.evaluate("document.querySelector('.st-dock-map circle[r=\"86\"]') !== null")).to eq(true)
          when 'station_plate'
            expect(screen.evaluate("document.querySelector('.st-plate-img').naturalWidth")).to be >= 1000
          when 'solar_map'
            expect(screen.evaluate("document.querySelectorAll('.st-solar-svg circle').length")).to be >= 10
          end
        end
        if preset == 'station_plate'
          expect(screen.evaluate(<<~JS)).to eq(true)
            (() => {
              const imgs = [...document.querySelectorAll('.st-plate-img')];
              const visible = imgs.filter(img => img.getBoundingClientRect().width > 0);
              return visible.length === 1 && visible[0].complete && visible[0].naturalWidth >= 1000;
            })()
          JS
        end
        if preset == 'mission_brief'
          expect(screen.evaluate(<<~JS)).to eq(true)
            (() => {
              const imgs = [...document.querySelectorAll('.terminal-ship-photo')];
              const visible = imgs.filter(img => img.getBoundingClientRect().width > 0 && getComputedStyle(img).visibility === 'visible');
              return visible.length === 1 && visible[0].complete && visible[0].naturalWidth >= 1000;
            })()
          JS
        end
        if preset == 'surface_survey' && (view != 'full' || orientation == 'portrait')
          expect(screen.evaluate(<<~JS)).to eq(true)
            (() => {
              const maps = [...document.querySelectorAll('.terminal-fraction-survey-map img')];
              const visible = maps.filter(map => map.getBoundingClientRect().width > 0);
              if (visible.length !== 1 || !visible[0].complete || visible[0].naturalWidth === 0) return false;
              const {width, height} = visible[0].getBoundingClientRect();
              const tall = visible[0].classList.contains('survey-tall');
              const scale = Math.max(width / (tall ? 350 : 560), height / (tall ? 560 : 350));
              // Furthest generated sites, including each marker's 12-unit outline.
              for (const x of [222, 434]) for (const y of [132, 208]) {
                const dx = (tall ? 175 - y : x - 280) * scale;
                const dy = (tall ? x - 280 : y - 175) * scale;
                if (Math.abs(dx) + 12 * scale > width / 2 || Math.abs(dy) + 12 * scale > height / 2) return false;
              }
              const svg = atob(visible[0].src.split(',')[1]);
              return svg.includes('fill="url(#survey-deep-stipple)"') ||
                svg.includes('fill="#aaa"') || svg.includes('fill="#bbb"');
            })()
          JS
        end
      end
    end
  end

  it 'keeps the vector docking schematic visible and in bounds across arbitrary stations' do
    data = trmnl.transform(now: '2026-11-17T00:00:00Z', custom_fields: { 'terminal_screen' => 'docking_clearance' }).data.except('trmnl')
    dock = data.fetch('docking_clearance')
    dock.merge!('kind' => 'ring', 'berth' => 'B-11', 'bearing' => '300°', 'berth_angle' => 300, 'side' => 'PORT SIDE', 'destination' => 'OUTER RELAY')
    screen = trmnl.render(view: 'full', transform: false, data: { 'IDX_0' => data })
    expect(screen).to have_text('OUTER RELAY').and(have_no_problems)
    expect(screen.evaluate("document.querySelector('.st-dock-map circle[r=\"86\"]') !== null")).to eq(true)
  end

  it 'highlights the surface docking pad matching the assigned berth identifier' do
    data = trmnl.transform(now: '2026-11-15T00:00:00Z', custom_fields: { 'terminal_screen' => 'docking_clearance' }).data.except('trmnl')
    dock = data.fetch('docking_clearance')
    dock.merge!('kind' => 'surface', 'berth' => 'A-08', 'berth_angle' => 210, 'bearing' => '210°')
    screen = trmnl.render(view: 'full', transform: false, data: { 'IDX_0' => data })
    expect(screen).to have_text('A-08').and(have_no_problems)
    expect(screen.evaluate("document.querySelector('.st-dock-pad-active')?.dataset.pad")).to eq('A')
  end

  slots.each do |view|
    it "shows one unavailable state in #{view} when the merge arrives empty" do
      screen = trmnl.render(view: view, transform: false, data: {})
      expect(screen).to have_text('Terminal data unavailable').and(have_no_problems)
      expect(screen.evaluate("document.querySelectorAll('.view .layout').length")).to eq(1)
    end
  end

  presets = scenarios.values.map { |scenario| scenario.dig('custom_fields', 'terminal_screen') }.uniq
  (presets + ['unknown']).each do |preset|
    it "handles #{preset} without primary data" do
      screen = trmnl.render(view: 'full', orientation: 'portrait', transform: false,
                            data: { 'IDX_0' => { 'active_screen' => preset } })
      expect(screen).to have_text('Terminal data unavailable').and(have_no_problems)
    end
  end

  [
    ['boarding_pass', { 'flight' => 'KS1701' }],
    ['boarding_pass', { 'flight' => { 'number' => 'KS1234' }, 'passenger' => 'S. VANCE', 'origin' => 'LUNA',
                        'destination' => 'EUROPA', 'origin_code' => 'LUN', 'destination_code' => 'EUR',
                        'gate' => 'A04', 'seat' => '12A', 'boarding' => '06:00', 'departure' => '06:30' }],
    ['docking_clearance', { 'berth_angle' => 'unknown' }],
    ['docking_clearance', { 'kind' => nil }],
    ['docking_clearance', { 'kind' => 'unknown' }],
    ['system_status', { 'systems' => [{ 'name' => 'OXYGEN', 'value' => 'unknown' }] }],
    ['surface_survey', { 'contours' => ['unavailable'], 'shading' => [] }],
    ['surface_survey', { 'relief' => 'unknown' }],
    ['surface_survey', { 'interval' => 'unknown' }],
    ['surface_survey', { 'contours' => ['M0 20', 'M10 30Z'] }],
    ['surface_survey', { 'contours' => ['M10 20L30 L40'] }],
    ['surface_survey', { 'contours' => ['M600 100L700 120', 'M0 350q0 10 0 20'], 'shading' => [] }],
    ['departure_board', { 'destinations' => [{}, { 'time' => '12:00', 'code' => ' ' }] }],
    ['departure_board', { 'destinations' => [{ 'code' => 'ENC', 'time' => '2026-12-01T09:30:00Z' }] }],
    ['signal_intercept', { 'trace' => '  ' }],
    ['signal_intercept', { 'trace' => '0,120' }],
    ['signal_intercept', { 'trace' => '0,120 4,missing' }],
    ['mission_log', { 'headline' => ' ' }],
    ['mission_log', { 'body' => false }],
    ['station_plate', { 'image' => '' }],
    ['solar_map', { 'bodies' => [] }],
    ['solar_map', { 'bodies' => [{}] }],
    ['solar_map', { 'bodies' => [{ 'code' => 'EAR', 'x' => 700, 'y' => 450, 'r' => 60 }] }],
    ['solar_map', { 'track_path' => 'M230 200Q' }],
    ['solar_map', { 'track_path' => 'M10 20 30Q40 50 60' }],
    ['solar_map', { 'track_path' => 'M230 200Q230 200 230 200' }],
    ['solar_map', { 'from_x' => nil, 'to_x' => nil }],
    ['solar_map', { 'to_x' => 10, 'to_y' => 10 }]
  ].each do |preset, payload|
    it "shows unavailable for #{preset} with #{payload.inspect}" do
      key = preset == 'boarding_pass' ? 'ticket' : preset
      data = trmnl.transform(custom_fields: { 'terminal_screen' => preset }).data
      data[key] = preset == 'boarding_pass' ? payload : data.fetch(key).merge(payload)
      screen = trmnl.render(view: 'quadrant', transform: false, data: data)
      expect(screen).to have_text('Terminal data unavailable').and(have_no_problems)
    end
  end

  %w[full half_vertical].each do |view|
    it "keeps the waveform in #{view} and draws markers only at reported positions within its samples" do
      data = trmnl.transform(custom_fields: { 'terminal_screen' => 'signal_intercept' }).data
      signal = data.fetch('signal_intercept')
      signal.merge!('kind' => 'BURST', 'distress' => false, 'trace' => '0,120 248,72 500,118')
      [nil, 'missing', -1, 501, 0, '500'].each do |marker|
        signal['marker'] = marker
        screen = trmnl.render(view: view, transform: false, data: data)
        expect(screen.evaluate("document.querySelector('.st-signal-trace').getTotalLength()")).to be_positive
        positions = screen.evaluate("[...document.querySelectorAll('.st-signal-marker')].map(el => el.getAttribute('transform'))")
        expect(positions.uniq).to eq([0, '500'].include?(marker) ? ["translate(#{marker},0)"] : [])
      end
    end

    it "keeps an acquired signal visible in #{view} when a legacy flag is the string false" do
      data = trmnl.transform(now: '2026-11-17T00:00:00Z', custom_fields: { 'terminal_screen' => 'signal_intercept' }).data
      data.fetch('signal_intercept')['distress'] = 'false'
      screen = trmnl.render(view: view, transform: false, data: data)
      expect(screen).not_to have_text('SOS')
      expect(screen.evaluate("[...document.querySelectorAll('.st-signal-marker')].some(el => el.getBoundingClientRect().width > 0)"))
        .to eq(true)
    end
  end

  it 'orders numeric and quoted meter percentages together, including zero and 100' do
    data = trmnl.transform(custom_fields: { 'terminal_screen' => 'system_status' }).data
    data['system_status']['systems'] = [80, '75', 100, '0'].map { |value| { 'name' => 'SENSOR', 'value' => value } }
    screen = trmnl.render(view: 'half_vertical', transform: false, data: data)
    expect(screen.evaluate("[...document.querySelectorAll('.terminal-fraction-meter strong')].map(el => el.textContent)"))
      .to eq(%w[0% 75% 80% 100%])
  end

  it 'keeps the radiation reading when samples are missing and distinguishes a real zero trend' do
    data = trmnl.transform(custom_fields: { 'terminal_screen' => 'system_status' }).data
    status = data.fetch('system_status')
    [nil, [], ['bad', nil], [0, 12]].each do |samples|
      status['radiation'] = samples
      screen = trmnl.render(view: 'full', transform: false, data: data)
      expect(screen).to have_text("#{status.fetch('dose')} mSv")
      if samples == [0, 12]
        expect(screen).to have_css('svg[aria-label="Radiation trend"] rect', count: 2)
      else
        expect(screen).to have_text('Trend unavailable')
      end
    end
  end

  %w[full half_vertical].each do |view|
    it "keeps status readings in #{view} when only one temperature sample arrives" do
      data = trmnl.transform(custom_fields: { 'terminal_screen' => 'system_status' }).data
      status = data.fetch('system_status')
      status['temperature_trace'] = '0,40'
      screen = trmnl.render(view: view, transform: false, data: data)
      expect(screen).to have_text('Trend unavailable').and(have_text(status.fetch('systemStatus')))
    end
  end

  %w[full half_horizontal].each do |view|
    it "draws a comma-separated survey segment in #{view}" do
      data = trmnl.transform(custom_fields: { 'terminal_screen' => 'surface_survey' }).data
      data.fetch('surface_survey').merge!('contours' => ['M100 100 L,200 200'], 'shading' => [])
      screen = trmnl.render(view: view, transform: false, data: data)
      length = screen.evaluate(<<~JS)
        (() => {
          const image = document.querySelector('img.survey-wide');
          const map = image
            ? new DOMParser().parseFromString(atob(image.src.split(',')[1]), 'image/svg+xml')
            : document.querySelector('.st-survey-map');
          return map.querySelector('path[d^="M100"]').getTotalLength();
        })()
      JS
      expect(length).to be_within(0.01).of(Math.hypot(100, 100))
    end
  end

  it 'places the compass and scale clear of survey sites near opposite corners' do
    data = trmnl.transform(custom_fields: { 'terminal_screen' => 'surface_survey' }).data
    data.fetch('surface_survey').merge!('site_x' => 185, 'site_y' => 90, 'site_b' => { 'x' => 440, 'y' => 310 },
                                        'elevations' => [0])
    screen = trmnl.render(view: 'full', transform: false, data: data)
    expect(screen.evaluate("[...document.querySelectorAll('.st-survey-datum div')].map(row => row.textContent.trim())"))
      .to eq(['A +0 M'])
    expect(screen.evaluate(<<~JS)).to eq(true)
      (() => {
        const labels = [...document.querySelectorAll('.st-survey-map g > text')];
        const bounds = text => labels.find(label => label.textContent === text).parentNode.getBoundingClientRect();
        return ['SITE A', 'SITE B'].every(site => ['N', '5 KM'].every(key => {
          const s = bounds(site), k = bounds(key);
          return s.right < k.left || s.left > k.right || s.bottom < k.top || s.top > k.bottom;
        }));
      })()
    JS
  end

  it 'separates survey callouts when the secondary site lies to the left of the primary site' do
    data = trmnl.transform(custom_fields: { 'terminal_screen' => 'surface_survey' }).data
    data.fetch('surface_survey').merge!('site_x' => 300, 'site_y' => 175, 'site_b' => { 'x' => 136, 'y' => 157 })
    screen = trmnl.render(view: 'full', transform: false, data: data)
    expect(screen.evaluate(<<~JS)).to eq(true)
      (() => {
        const sites = [...document.querySelectorAll('.st-survey-map text')].filter(el => el.textContent.startsWith('SITE'));
        const [a, b] = sites.map(site => site.previousElementSibling.getBoundingClientRect());
        return b.bottom < a.top || b.top > a.bottom;
      })()
    JS
  end

  [false, true].each do |wrapped|
    it "keeps an off-center survey site visible in the OG horizontal half (wrapped=#{wrapped})" do
      data = trmnl.transform(custom_fields: { 'terminal_screen' => 'surface_survey' }).data.except('trmnl')
      data.fetch('surface_survey').merge!('site_x' => 222, 'site_y' => 75, 'site_b' => nil,
                                          'contours' => ['M600 100L700 120', 'M0 0L10 10'], 'shading' => [])
      screen = trmnl.render(view: 'half_horizontal', device: 'og_png', transform: false,
                            data: wrapped ? { 'IDX_0' => data } : data)
      box = screen.box('.survey-wide')
      scale = [box.width / 560.0, box.height / 350.0].min
      x = (box.left + box.width / 2 - 58 * scale).round
      y = (box.top + box.height / 2 - 100 * scale).round
      pixel = IO.popen(['magick', screen.png_path, '-format', "%[fx:p{#{x},#{y}}.r]", 'info:'], &:read)
      expect(pixel).to eq('0')
    end
  end

  %w[full quadrant].each do |view|
    it "keeps usable departures and literal angle brackets in #{view}" do
      row = { 'code' => 'ENC', 'time' => '08:26', 'gate' => 'B08' }
      unassigned = { 'code' => 'MAR', 'time' => '09:10' }
      board = { 'title' => 'Boards <East>', 'destinations' => [{ 'code' => 'BAD' }, row, unassigned] }
      screen = trmnl.render(view: view, transform: false, data: { 'active_screen' => 'departure_board', 'departure_board' => board })
      expect(screen).to have_text('Boards <East>').and(have_text('B08')).and(have_text('TBD')).and(have_no_problems)
      expect(screen).not_to have_text('BAD')
    end
  end

  it 'uses the supplied fuel and leaves absent or invalid vessel readings unknown' do
    brief = { 'missionCode' => 'OP-ARKLIGHT', 'details' => { 'objective' => 'SURVEY EUROPA', 'duration' => '12 SOLS',
              'crew' => '6', 'cargo' => '2 TONS', 'risk' => 'LOW', 'fuel' => '41% CAPACITY' },
              'gauges' => [{ 'label' => 'O2', 'value' => 120 }, { 'label' => 'POWER', 'value' => 'offline' }] }
    screen = trmnl.render(view: 'quadrant', transform: false, data: { 'active_screen' => 'mission_brief', 'mission_brief' => brief })
    expect(screen.evaluate("[...document.querySelectorAll('progress')].map(gauge => gauge.value)")).to eq([41])
    expect(screen).to have_text('—')
    expect(screen).not_to have_text('120%')
    expect(screen).not_to have_text('offline%')
  end

  it 'preserves mission details and shows Transfer unavailable when transfer data is absent or malformed' do
    brief = { 'missionCode' => 'OP-ARKLIGHT', 'details' => { 'objective' => 'SURVEY EUROPA', 'duration' => '12 SOLS',
              'crew' => '6', 'cargo' => '2 TONS', 'risk' => 'LOW', 'fuel' => '41% CAPACITY' } }
    screen = trmnl.render(view: 'full', transform: false, data: { 'active_screen' => 'mission_brief', 'mission_brief' => brief })
    expect(screen).to have_text('SURVEY EUROPA').and(have_text('Transfer unavailable')).and(have_no_overflow)
    expect(screen).not_to have_text('FLIP-AND-BURN')
    expect(screen).not_to have_text('4.2 KM/S')
    expect(screen.evaluate("document.querySelector('.terminal-orbit')")).to be_nil

    data = trmnl.transform(custom_fields: { 'terminal_screen' => 'mission_brief' }).data
    data.fetch('mission_brief').fetch('transfer')['path'] = 'M10 20 30Q40 50 60'
    malformed = trmnl.render(view: 'full', transform: false, data: data, asset_overrides: artwork_overrides)
    expect(malformed).to have_text('Transfer unavailable').and(have_no_overflow)
    expect(malformed.evaluate("document.querySelector('.terminal-orbit')")).to be_nil
  end

  slots.each do |view|
    it "uses the mission figure space for the objective in #{view} when the ship is missing" do
      data = trmnl.transform(custom_fields: { 'terminal_screen' => 'mission_brief' }).data
      brief = data.fetch('mission_brief')
      brief.delete('ship')
      screen = trmnl.render(view: view, transform: false, data: data)
      expect(screen).to have_text(brief.fetch('details').fetch('objective')).and(have_no_overflow)
      expect(screen.evaluate("document.querySelector('.terminal-ship, .terminal-fraction-ship')")).to be_nil
      summary = view == 'full' ? '.terminal-brief-details' : '.terminal-fraction-brief-summary'
      expect(screen.box(summary).width).to be > screen.box('.view').width * 0.55
    end
  end

  it 'only reserves a mission figure for a hull with a visible filled outline' do
    data = trmnl.transform(custom_fields: { 'terminal_screen' => 'mission_brief' }).data
    ship = data.fetch('mission_brief').fetch('ship')
    ship.delete('image')
    ['M10 48', 'M10 48Z', 'M10 48L20 48 30 48Z', 'M300 10L310 20V30Z', 'M10 48LZ'].each do |hull|
      ship.merge!('hull' => hull, 'etch' => '')
      screen = trmnl.render(view: 'quadrant', transform: false, data: data)
      expect(screen.evaluate("document.querySelector('.terminal-fraction-ship')")).to be_nil
    end
    %w[M10,10Q20,0,30,10Z M10,10H20V20Z].each do |hull|
      ship['hull'] = hull
      screen = trmnl.render(view: 'quadrant', transform: false, data: data)
      expect(screen.box('.terminal-fraction-ship').width).to be_positive
    end
  end

  it 'renders the photo plate and vector silhouette fallback of every ship in the fleet' do
    fleet = JSON.parse(IO.popen(['node', '--input-type=module', '-e',
                                 "import { fleet } from './fleet.mjs'; console.log(JSON.stringify(fleet))"], &:read))
    data = trmnl.transform(custom_fields: { 'terminal_screen' => 'mission_brief' }).data
    fleet.each do |ship|
      data.fetch('mission_brief')['ship'] = ship
      screen = trmnl.render(view: 'full', transform: false, data: data, asset_overrides: artwork_overrides)
      expect(screen).to have_text(ship.fetch('name')).and(have_no_problems)
      expect(screen.evaluate("document.querySelector('.terminal-ship-photo').naturalWidth")).to be >= 1000
      data.fetch('mission_brief')['ship'] = ship.reject { |key, _| key == 'image' }
      fallback = trmnl.render(view: 'full', transform: false, data: data)
      expect(fallback.evaluate("document.querySelector('.terminal-ship-vector path[fill=white]').getBBox().width")).to be_positive
    end
  end

  it 'shows an unsplit waveform when the samples have no point at the split' do
    signal = { 'trace' => '0,120 500,118', 'kind' => 'QUIET SCAN', 'source' => 'DEEP FIELD',
               'frequency' => '1420.406', 'repeat_interval' => '00:59' }
    screen = trmnl.render(view: 'half_vertical', orientation: 'portrait', transform: false,
                          data: { 'active_screen' => 'signal_intercept', 'signal_intercept' => signal })
    expect(screen.box('.terminal-fraction-scope').width).to be_positive
    expect(screen.evaluate("document.querySelector('.terminal-fraction-scope-split') === null")).to eq(true)
  end

  ['', 'left', 0, 561].each do |x|
    it "shows unavailable when the survey callout cannot use site x=#{x.inspect}" do
      survey = { 'world' => 'MARS', 'sector' => '01', 'feature' => 'RIDGE', 'relief' => 120,
                 'interval' => 10, 'status' => 'COMPLETE', 'contours' => ['M0 20L560 30'], 'site_x' => x, 'site_y' => 150 }
      screen = trmnl.render(view: 'full', transform: false,
                            data: { 'active_screen' => 'surface_survey', 'surface_survey' => survey })
      expect(screen).to have_text('Terminal data unavailable')
    end
  end

  it 'keeps the first validated contour visible on narrow 1-bit surface surveys' do
    survey = { 'world' => 'MARS', 'sector' => '01', 'feature' => 'RIDGE', 'relief' => 120,
               'interval' => 10, 'status' => 'COMPLETE', 'contours' => ['M0 20L560 30'], 'site_x' => 240, 'site_y' => 150 }
    screen = trmnl.render(device: 'og_png', view: 'quadrant', orientation: 'portrait', transform: false,
                          data: { 'active_screen' => 'surface_survey', 'surface_survey' => survey })
    svg = screen.evaluate("atob(document.querySelector('.terminal-fraction-survey-map img').src.split(',')[1])")
    expect(svg).to include('d="M0 20L560 30"')
    expect(svg).not_to include('class="c-minor" d="M0 20L560 30"')
  end

  [['2026-11-17', 242, 0], ['2027-02-13', 248, 0], ['2027-01-04', 251, 1]].each do |day, x, pane|
    it "keeps the split acquisition marker at #{x} in pane #{pane + 1}" do
      screen = trmnl.render(device: 'og_png', view: 'half_vertical', orientation: 'portrait',
                            now: "#{day}T00:00:00Z", custom_fields: { 'terminal_screen' => 'signal_intercept' })
      markers = screen.evaluate(<<~JS)
        [...document.querySelectorAll('.terminal-fraction-scope-split svg')]
          .filter(svg => svg.getBoundingClientRect().width > 0)
          .map(svg => svg.querySelector('.st-signal-marker')?.getAttribute('transform') ?? null)
      JS
      expected = [nil, nil]
      expected[pane] = "translate(#{x},0)"
      expect(markers).to eq(expected)
      expect(screen.evaluate(<<~JS)).to eq(true)
        (() => {
          const marker = document.querySelector('.terminal-fraction-scope-split .st-signal-marker');
          const frame = marker.ownerSVGElement.getBoundingClientRect();
          const arrows = marker.getBoundingClientRect();
          return arrows.left > frame.left + frame.width * 0.15 && arrows.right < frame.right - frame.width * 0.15;
        })()
      JS
    end
  end

  it 'renders the scheduled rotation screen with shipped defaults' do
    preview = config.fetch('default_preview')
    screen = trmnl.render(view: 'quadrant', device: 'og_png', now: preview.fetch('now'),
                          asset_overrides: artwork_overrides)
    expect(screen).to have_text(preview.fetch('expect_text')).and(have_no_transform_error)
  end
end
