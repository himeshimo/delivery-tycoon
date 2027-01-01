// Metres, seconds, radians. These are gameplay parameters, not a road speed limit.
export const pcx=Object.freeze({
  code:'pcx',dimensions:[1.935,.740,1.125],kg:133,riderKg:65,
  drive:'CVT',engine:'single4',maxKmh:98,base:1.315,axles:[-.6575,.6575],
  radius:[.2548,.2561],eye:[0,1.432,.287],seat:[0,.764,.238],fov:69,
  curveSpeed:105/3.6,referenceMass:198, // calibrated CVT curve, independent of the limiter
  power:3.55,brake:6.7,coast:.52,drag:.00125,grip:4.2,turn:.60,bank:true,
  mirrors:{angle:.25,down:.146,fov:38,steer:.48,convex:.18},
  sound:{idle:1580,cruise:4500,red:8650,cycles:2},lamps:['head','tail','brake','left','right'],cluster:'DigitalCluster'
})

// Region-free performance records. A limit alone is not a drivable profile.
// Supply mass, axles, power, steering, braking and the relevant controller before mounting.
export const profiles=Object.freeze({
  pcx,
  durvan:Object.freeze({code:'durvan',maxKmh:140}),
  gyroCanopy:Object.freeze({code:'gyroCanopy',maxKmh:60})
})
