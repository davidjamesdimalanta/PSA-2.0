# Globe geography source

`natural-earth-land-50m-v5.1.2.png` is an equirectangular 4096×2048 land mask
generated from Natural Earth’s `ne_50m_land` vector layer, release `v5.1.2`.

- Source: https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_50m_land.geojson
- Projection: WGS84 longitude/latitude mapped to equirectangular UV coordinates
- Horizontal resolution: 0.087890625° per pixel
- Vertical resolution: 0.087890625° per pixel

The globe geometry retains each dot’s longitude and latitude as a Float32
buffer attribute. The mask determines land/ocean visibility; it does not replace
or quantize those geographic coordinates.
