import ee

# Initialize Google Earth Engine
ee.Initialize(project='coolspot-urban-heat-mapping')

# Visakhapatnam study area
aoi = ee.Geometry.Rectangle([83.0, 17.5, 83.5, 18.0])

# Load Landsat 8 satellite images for 2025
collection = (
    ee.ImageCollection('LANDSAT/LC08/C02/T1_L2')
    .filterBounds(aoi)
    .filterDate('2025-01-01', '2026-01-01')
    .filter(ee.Filter.lt('CLOUD_COVER', 30))
)

print("Available images:", collection.size().getInfo())

# Select the least cloudy image
image = ee.Image(collection.sort('CLOUD_COVER').first())

# Calculate Land Surface Temperature in Celsius
lst = (
    image.select('ST_B10')
    .multiply(0.00341802)
    .add(149.0)
    .subtract(273.15)
    .rename('LST_C')
)

# Calculate NDVI
ndvi = (
    image.normalizedDifference(['SR_B5', 'SR_B4'])
    .rename('NDVI')
)

# Combine LST and NDVI
result = lst.addBands(ndvi).clip(aoi)

# Calculate average values
statistics = result.reduceRegion(
    reducer=ee.Reducer.mean(),
    geometry=aoi,
    scale=30,
    maxPixels=1e9
)

print("\n--- COOLSPOT SATELLITE ANALYSIS ---")
print("Image date:", image.date().format('YYYY-MM-dd').getInfo())
print("Average LST (Celsius):", statistics.get('LST_C').getInfo())
print("Average NDVI:", statistics.get('NDVI').getInfo())

# Identify hot and potential cool zones
hot = lst.gte(35).And(ndvi.lt(0.3)).rename('Hot_Zone')
cool = lst.lte(30).And(ndvi.gte(0.3)).rename('Potential_Cool_Spot')

print("\nHot zone pixels:", hot.reduceRegion(
    reducer=ee.Reducer.sum(),
    geometry=aoi,
    scale=30,
    maxPixels=1e9
).get('Hot_Zone').getInfo())

print("Potential cool spot pixels:", cool.reduceRegion(
    reducer=ee.Reducer.sum(),
    geometry=aoi,
    scale=30,
    maxPixels=1e9
).get('Potential_Cool_Spot').getInfo())

print("\nCoolSpot satellite analysis completed!")