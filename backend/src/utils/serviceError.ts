class ServiceError extends Error {
  public error: string

  constructor(error: string) {
    super(error)
    this.name = 'ServiceError'
    this.error = error
  }
}

export default ServiceError
