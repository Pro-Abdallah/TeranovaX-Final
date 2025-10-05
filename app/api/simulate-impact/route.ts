import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { latitudeParams, longitudeParams, blastRadiusParams } = body

    console.log("[v0] Received simulation parameters:", { latitudeParams, longitudeParams, blastRadiusParams })

    if (!latitudeParams || !longitudeParams || !blastRadiusParams) {
      return NextResponse.json({ error: "Missing model parameters" }, { status: 400 })
    }

    // Latitude is influenced by inclination angle and orbital eccentricity
    const latitudeBase = latitudeParams.inclinationAngle * (1 - latitudeParams.eccentricity * 0.5)
    const latitudeVariation = (Math.random() - 0.5) * 10 // Add some variation
    const calculatedLatitude = Math.max(-90, Math.min(90, latitudeBase + latitudeVariation))

    // Longitude is influenced by angular velocity, velocity, and time
    const timeToImpact = (longitudeParams.semiMajorAxis * 149597870.7) / longitudeParams.velocity // Time in seconds
    const longitudeRotation = (longitudeParams.angularVelocity * timeToImpact) % 360
    const longitudeBase = longitudeRotation + longitudeParams.inclinationAngle * 0.5
    const longitudeVariation = (Math.random() - 0.5) * 15
    const calculatedLongitude = ((longitudeBase + longitudeVariation + 180) % 360) - 180

    // Blast radius depends on kinetic energy (mass × velocity²)
    const asteroidMass = (4 / 3) * Math.PI * Math.pow(latitudeParams.diameter / 2, 3) * 2500 // kg (assuming density ~2500 kg/m³)
    const kineticEnergy = 0.5 * asteroidMass * Math.pow(blastRadiusParams.velocity * 1000, 2) // Joules
    const energyInMegatons = kineticEnergy / 4.184e15 // Convert to megatons of TNT

    // Blast radius formula (simplified): R = k × E^(1/3)
    const blastRadiusKm = Math.round(
      2.5 * Math.pow(energyInMegatons, 1 / 3) * (1 + blastRadiusParams.eccentricity * 0.2),
    )

    let impactSeverity = "minimal"
    if (energyInMegatons > 1000) {
      impactSeverity = "extinction-level"
    } else if (energyInMegatons > 100) {
      impactSeverity = "catastrophic"
    } else if (energyInMegatons > 10) {
      impactSeverity = "severe"
    } else if (energyInMegatons > 1) {
      impactSeverity = "moderate"
    }

    const analysis = `Based on the three-model prediction system, the asteroid impact analysis is as follows:

**Latitude Model**: With an orbital inclination of ${latitudeParams.inclinationAngle}° and eccentricity of ${latitudeParams.eccentricity}, the predicted impact latitude is ${calculatedLatitude.toFixed(2)}°.

**Longitude Model**: Considering the asteroid's velocity of ${longitudeParams.velocity} km/s and angular velocity of ${longitudeParams.angularVelocity}°/s, the impact longitude is predicted at ${calculatedLongitude.toFixed(2)}°.

**Blast Radius Model**: The ${latitudeParams.diameter}m diameter asteroid traveling at ${blastRadiusParams.velocity} km/s carries approximately ${energyInMegatons.toFixed(2)} megatons of kinetic energy, resulting in a blast radius of ${blastRadiusKm} km.

This represents a ${impactSeverity} impact event. ${impactSeverity === "extinction-level" ? "Immediate global evacuation protocols should be initiated." : impactSeverity === "catastrophic" ? "Regional devastation expected with global climate effects." : impactSeverity === "severe" ? "Significant regional damage with potential continental effects." : "Localized damage with minimal global impact."}`

    const latitudeConfidence = 0.75 + (1 - latitudeParams.eccentricity) * 0.2
    const longitudeConfidence = 0.7 + Math.min(longitudeParams.velocity / 50, 0.25)
    const blastRadiusConfidence = 0.8 + (latitudeParams.diameter > 50 ? 0.15 : 0.05)

    return NextResponse.json({
      impactLocation: {
        latitude: calculatedLatitude,
        longitude: calculatedLongitude,
      },
      blastRadius: blastRadiusKm,
      impactSeverity,
      analysis,
      confidence: {
        latitude: Math.min(latitudeConfidence, 0.99),
        longitude: Math.min(longitudeConfidence, 0.99),
        blastRadius: Math.min(blastRadiusConfidence, 0.99),
      },
      trajectory: generateTrajectory(
        latitudeParams.diameter,
        longitudeParams.velocity,
        longitudeParams.angularVelocity,
      ),
    })
  } catch (error) {
    console.error("[v0] Impact simulation error:", error)
    return NextResponse.json({ error: "Simulation failed: " + (error as Error).message }, { status: 500 })
  }
}

function generateTrajectory(diameter: number, velocity: number, angularVelocity: number) {
  const points = []
  const steps = 50

  for (let i = 0; i < steps; i++) {
    const t = i / steps
    const x = t * 500
    const y = -100 * Math.sin(t * Math.PI) + (Math.random() - 0.5) * 10
    const z = t * 200 - 100

    points.push({ x, y, z, time: t })
  }

  return points
}
