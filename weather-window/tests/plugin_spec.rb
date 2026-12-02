# frozen_string_literal: true

require 'json'

RSpec.describe 'Weather Window' do
  let(:now) { Time.utc(2026, 11, 12, 20) }
  let(:custom_fields) { { location: '40.71,-74.01', landscape: 'lighthouse-headland', footer: 'weekly' } }
  let(:forecast) { JSON.parse(File.read(File.join(__dir__, 'fixtures/open-meteo-drizzle.json'))) }
  let(:forecast_url) { 'https://api.open-meteo.com/v1/forecast?*' }
  let(:mocks) do
    {
      forecast_url => { json: forecast },
      'https://trmnl.com/custom_plugin_example_data.json' => { json: {} }
    }
  end

  it_behaves_like 'a publishable recipe'
end
