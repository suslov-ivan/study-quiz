const required = ['SONAR_HOST_URL', 'SONAR_TOKEN']
const missing = required.filter((name) => !process.env[name]?.trim())

if (missing.length) {
  console.error('SonarQube analysis requires environment variables: ' + missing.join(', '))
  process.exitCode = 1
}
