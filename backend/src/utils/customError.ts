class CustomError extends Error {
  public errorMessages: string[]

  constructor(errorMessages: string | string[]) {
    const messages = Array.isArray(errorMessages) ? errorMessages : [errorMessages]
    super(messages[0])
    this.name = 'CustomError'
    this.errorMessages = messages
  }
}

export default CustomError
