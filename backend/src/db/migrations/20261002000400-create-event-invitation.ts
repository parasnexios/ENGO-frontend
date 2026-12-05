'use strict'
import { QueryInterface, DataTypes, Sequelize } from 'sequelize'

module.exports = {
  up: async (queryInterface: QueryInterface, Sequelize: Sequelize) => {
    await queryInterface.createTable('event_invitation', {
      invitation_id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      uuid: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4(),
        allowNull: false
      },
      event_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'event',
          key: 'event_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      donor_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: 'donor',
          key: 'donor_id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      channel: {
        type: DataTypes.ENUM('WHATSAPP', 'SMS', 'EMAIL'),
        defaultValue: 'WHATSAPP'
      },
      status: {
        type: DataTypes.ENUM('SENT', 'ACCEPTED', 'DECLINED', 'PENDING'),
        defaultValue: 'SENT'
      },
      sent_at: {
        type: DataTypes.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      created_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updated_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      }
    })
  },

  down: async (queryInterface: QueryInterface) => {
    await queryInterface.dropTable('event_invitation')
  }
}
